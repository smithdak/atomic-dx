#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readMcpResource, RESOURCES } from "./resources.js";
import { callMcpTool, TOOLS } from "./tools.js";
import { findWorkspaceRoot } from "./workspace.js";

const PROTOCOL_VERSION = "2025-11-25";
const SERVER_INFO = {
  name: "atomic-dx-mcp",
  version: "1.0.0"
};

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

class JsonRpcError extends Error {
  constructor(
    public readonly code: number,
    message: string
  ) {
    super(message);
  }
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

export async function handleJsonRpcRequest(
  rawMessage: unknown,
  rootDir?: string
): Promise<JsonRpcResponse | null> {
  if (!rawMessage || typeof rawMessage !== "object" || Array.isArray(rawMessage)) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid Request" }
    };
  }

  const req = rawMessage as JsonRpcRequest;
  const hasId = Object.prototype.hasOwnProperty.call(req, "id") && req.id !== undefined;
  const id = hasId ? (req.id ?? null) : null;

  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid Request: expected jsonrpc '2.0' and method string." }
    };
  }

  // Notifications carry no id and must not receive a response
  if (!hasId || req.method.startsWith("notifications/")) {
    return null;
  }

  const resolvedRoot = rootDir ?? (await findWorkspaceRoot());
  const params = asObject(req.params);

  try {
    switch (req.method) {
      case "initialize":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            serverInfo: SERVER_INFO,
            capabilities: {
              tools: {},
              resources: {}
            }
          }
        };

      case "ping":
        return { jsonrpc: "2.0", id, result: {} };

      case "tools/list":
        return {
          jsonrpc: "2.0",
          id,
          result: { tools: TOOLS }
        };

      case "tools/call": {
        const name = typeof params.name === "string" ? params.name : "";
        if (!name) {
          throw new JsonRpcError(-32602, "Invalid params: missing tool name.");
        }
        const toolArgs = asObject(params.arguments);
        const toolDef = TOOLS.find((t) => t.name === name);
        if (!toolDef) {
          throw new JsonRpcError(-32602, `Unknown tool '${name}'.`);
        }
        try {
          const result = await callMcpTool(resolvedRoot, name, toolArgs);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
            }
          };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ ok: false, error: message }, null, 2) }],
              isError: true
            }
          };
        }
      }

      case "resources/list":
        return {
          jsonrpc: "2.0",
          id,
          result: { resources: RESOURCES }
        };

      case "resources/read": {
        const uri = typeof params.uri === "string" ? params.uri : "";
        if (!uri) {
          throw new JsonRpcError(-32602, "Invalid params: missing resource uri.");
        }
        try {
          const readResult = await readMcpResource(resolvedRoot, uri);
          return {
            jsonrpc: "2.0",
            id,
            result: readResult
          };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new JsonRpcError(-32602, message);
        }
      }

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${req.method}` }
        };
    }
  } catch (err) {
    if (err instanceof JsonRpcError) {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: err.code, message: err.message }
      };
    }
    const message = err instanceof Error ? err.message : String(err);
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message }
    };
  }
}

function writeJsonLine(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

export async function startStdioServer(explicitRoot?: string): Promise<void> {
  const rootDir = await findWorkspaceRoot(explicitRoot);
  process.stderr.write(`[atomic-dx-mcp] stdio server ready (root: ${rootDir})\n`);

  let buffer = "";
  let queue = Promise.resolve();

  const processLine = async (line: string): Promise<void> => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      writeJsonLine({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON" }
      });
      return;
    }

    if (Array.isArray(parsed)) {
      const responses: JsonRpcResponse[] = [];
      for (const item of parsed) {
        const res = await handleJsonRpcRequest(item, rootDir);
        if (res) responses.push(res);
      }
      if (responses.length > 0) {
        writeJsonLine(responses);
      }
      return;
    }

    const res = await handleJsonRpcRequest(parsed, rootDir);
    if (res) {
      writeJsonLine(res);
    }
  };

  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      queue = queue.then(() => processLine(line)).catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[atomic-dx-mcp] fatal line error: ${msg}\n`);
      });
    }
  });

  process.stdin.on("end", () => {
    if (buffer.trim()) {
      const trailing = buffer;
      buffer = "";
      queue = queue.then(() => processLine(trailing));
    }
    void queue.then(() => {
      process.exitCode = 0;
    });
  });
}

export { TOOLS, callMcpTool } from "./tools.js";
export { RESOURCES, readMcpResource } from "./resources.js";
export { findWorkspaceRoot, initClientWorkspace } from "./workspace.js";

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  await startStdioServer();
}
