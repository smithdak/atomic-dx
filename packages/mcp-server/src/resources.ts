import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadPlaybooks } from "@atomic-dx/compiler";
import { loadPacks, loadRegistry } from "./workspace.js";

export interface McpResourceDescriptor {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export const RESOURCES: McpResourceDescriptor[] = [
  {
    uri: "atomic://registry",
    name: "atomic-dx Plugin & Agent Registry",
    description: "Compiled registry of all atomic-dx plugins, specialist subagents, skills, hooks, and capability declarations.",
    mimeType: "application/json"
  },
  {
    uri: "atomic://packs",
    name: "atomic-dx Role+Generation Packs",
    description: "All Role+Generation packs resolving non-conflicting plugin bundles across modern, legacy, bridge, cloud/AI, and managed ops.",
    mimeType: "application/json"
  },
  {
    uri: "atomic://scorecard",
    name: "atomic-dx Eval & SkillShift Scorecard",
    description: "Deterministic trigger F1, task pass@1, collision, and SkillShift drift metrics from benchmarks/scorecard.json.",
    mimeType: "application/json"
  },
  {
    uri: "atomic://playbooks",
    name: "atomic-dx Engagement Delegation Playbooks",
    description: "All 5 engagement delegation playbooks with specialist phase owners, parallel workstreams, verifier commands, and human approval gates.",
    mimeType: "application/json"
  }
];

export async function readMcpResource(
  rootDir: string,
  uri: string
): Promise<{ contents: Array<{ uri: string; mimeType: string; text: string }> }> {
  if (uri === "atomic://registry") {
    const registry = await loadRegistry(rootDir);
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(registry, null, 2)
        }
      ]
    };
  }

  if (uri === "atomic://packs") {
    const packs = await loadPacks(rootDir);
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(packs, null, 2)
        }
      ]
    };
  }

  if (uri === "atomic://scorecard") {
    const scorecardPath = path.join(rootDir, "benchmarks", "scorecard.json");
    const raw = await readFile(scorecardPath, "utf8");
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: raw
        }
      ]
    };
  }

  if (uri === "atomic://playbooks") {
    const playbooks = await loadPlaybooks(rootDir);
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              schemaVersion: "1.0.0",
              playbookCount: playbooks.length,
              playbooks
            },
            null,
            2
          )
        }
      ]
    };
  }

  throw new Error(`Unknown resource URI: ${uri}`);
}
