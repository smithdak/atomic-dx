import path from "node:path";
import { generateFromAtomicModel, type GenerateTargetOption } from "@atomic-dx/atomic-codegen";
import {
  detectProject,
  listTeam,
  planDelegation,
  type Generation,
  type Platform
} from "@atomic-dx/compiler";
import { runAudit } from "@atomic-dx/security-scanner";
import { initClientWorkspace } from "./workspace.js";

export interface McpToolDescriptor {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const VALID_PLATFORMS = new Set<Platform>(["sitecore", "optimizely", "umbraco", "universal"]);
const VALID_GENERATIONS = new Set<Generation>(["modern", "legacy", "universal"]);
const VALID_CODEGEN_TARGETS = new Set<GenerateTargetOption>(["all", "sitecore", "optimizely", "umbraco", "gherkin"]);

export const TOOLS: McpToolDescriptor[] = [
  {
    name: "atomic_plan_delegation",
    description:
      "Select the matching engagement playbook under the Skills-First 1+3 architecture (1 Principal FDE main loop + 3 isolation boundaries: context-quarantine, adversarial-security, independent-review), progressively assign platform skills, map parallel phases and human approval gates, and exclude conflicting legacy/modern plugins.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["objective"],
      properties: {
        objective: {
          type: "string",
          description: "Client objective, engagement description, or playbook ID (e.g. 'rfp-to-proposal')."
        },
        playbookId: {
          type: "string",
          description: "Optional explicit playbook ID override."
        },
        clientSlug: {
          type: "string",
          pattern: "^[a-z0-9-]+$",
          description: "Optional lowercase kebab-case client workspace slug."
        },
        platform: {
          type: "string",
          enum: ["sitecore", "optimizely", "umbraco", "universal"],
          description: "Target DXP platform."
        },
        generation: {
          type: "string",
          enum: ["modern", "legacy", "universal"],
          description: "Target platform generation."
        }
      }
    }
  },
  {
    name: "atomic_detect_estate",
    description:
      "Inspect a codebase directory for Sitecore, Optimizely, or Umbraco packages, TFMs, EOL flags, and recommended atomic-dx pack.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["targetDir"],
      properties: {
        targetDir: {
          type: "string",
          description: "Absolute or workspace-relative path to the client repository or solution folder."
        }
      }
    }
  },
  {
    name: "atomic_generate_dxp",
    description:
      "Generate Sitecore Content SDK, Optimizely CMS 13/Graph, Umbraco 17 uSync/Bellissima, and Gherkin QA artifacts from a canonical atomic-content-model JSON file.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["modelPath", "outDir"],
      properties: {
        modelPath: {
          type: "string",
          description: "Path to canonical atomic-content-model JSON file."
        },
        outDir: {
          type: "string",
          description: "Output directory for generated DXP artifacts."
        },
        target: {
          type: "string",
          enum: ["all", "sitecore", "optimizely", "umbraco", "gherkin"],
          description: "Codegen target (defaults to 'all')."
        }
      }
    }
  },
  {
    name: "atomic_init_client",
    description:
      "Scaffold a client-isolated workspace (.atomic-dx.json, .agents/plugins.json, AGENTS.md) pinned to a non-conflicting Role+Generation pack.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["clientSlug", "packId", "targetDir"],
      properties: {
        clientSlug: {
          type: "string",
          pattern: "^[a-z0-9-]+$",
          description: "Lowercase kebab-case client identifier."
        },
        packId: {
          type: "string",
          description: "Role+Generation pack ID (e.g. 'agency-operator', 'sitecore', 'sitecore-legacy')."
        },
        targetDir: {
          type: "string",
          description: "Directory where client isolation files will be written."
        }
      }
    }
  },
  {
    name: "atomic_audit_repo",
    description:
      "Run SkillsBench token budget, portability, stealth Unicode, and Toxic-Flow security auditing across atomic-dx plugins.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        rootDir: {
          type: "string",
          description: "Optional atomic-dx repository root (defaults to detected workspace root)."
        }
      }
    }
  },
  {
    name: "atomic_list_team",
    description:
      "List the Skills-First Agency roster (1 Principal FDE + 3 Isolation Boundaries across 17 plugins and 49 progressive skills) with each frontier agent's isolationBoundary, plugin, roles, packs, skills, and approval/read-only flags.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        role: {
          type: "string",
          description: "Optional role filter (e.g. 'architect', 'commerce', 'cloud', 'ops', 'qa')."
        },
        platform: {
          type: "string",
          enum: ["sitecore", "optimizely", "umbraco", "universal"],
          description: "Optional platform filter."
        }
      }
    }
  }
];

function getOptionalString(args: Record<string, unknown>, key: string): string | undefined {
  const val = args[key];
  if (val === undefined || val === null) return undefined;
  if (typeof val !== "string") {
    throw new Error(`Invalid parameter '${key}': expected string.`);
  }
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function getRequiredString(args: Record<string, unknown>, key: string): string {
  const val = getOptionalString(args, key);
  if (!val) {
    throw new Error(`Missing required parameter '${key}'.`);
  }
  return val;
}

export async function callMcpTool(
  rootDir: string,
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case "atomic_plan_delegation": {
      const playbookId = getOptionalString(args, "playbookId");
      const objective = getOptionalString(args, "objective") ?? playbookId;
      if (!objective) {
        throw new Error("Missing required parameter 'objective' (or 'playbookId').");
      }
      const clientSlug = getOptionalString(args, "clientSlug");
      const platformRaw = getOptionalString(args, "platform");
      const generationRaw = getOptionalString(args, "generation");

      if (platformRaw && !VALID_PLATFORMS.has(platformRaw as Platform)) {
        throw new Error(`Invalid platform '${platformRaw}'.`);
      }
      if (generationRaw && !VALID_GENERATIONS.has(generationRaw as Generation)) {
        throw new Error(`Invalid generation '${generationRaw}'.`);
      }

      return planDelegation(rootDir, {
        objective,
        ...(playbookId ? { playbookId } : {}),
        ...(clientSlug ? { clientSlug } : {}),
        ...(platformRaw ? { platform: platformRaw as Platform } : {}),
        ...(generationRaw ? { generation: generationRaw as Generation } : {})
      });
    }

    case "atomic_detect_estate": {
      const targetDir = getRequiredString(args, "targetDir");
      return detectProject(path.resolve(rootDir, targetDir));
    }

    case "atomic_generate_dxp": {
      const modelPath = getRequiredString(args, "modelPath");
      const outDir = getRequiredString(args, "outDir");
      const targetRaw = getOptionalString(args, "target") ?? "all";
      if (!VALID_CODEGEN_TARGETS.has(targetRaw as GenerateTargetOption)) {
        throw new Error(`Invalid target '${targetRaw}'. Expected one of: all, sitecore, optimizely, umbraco, gherkin.`);
      }
      return generateFromAtomicModel({
        modelPath: path.resolve(rootDir, modelPath),
        outDir: path.resolve(rootDir, outDir),
        target: targetRaw as GenerateTargetOption
      });
    }

    case "atomic_init_client": {
      const clientSlug = getRequiredString(args, "clientSlug");
      const packId = getRequiredString(args, "packId");
      const targetDir = getRequiredString(args, "targetDir");
      return initClientWorkspace(rootDir, { clientSlug, packId, targetDir });
    }

    case "atomic_audit_repo": {
      const targetRoot = getOptionalString(args, "rootDir");
      return runAudit(targetRoot ? path.resolve(rootDir, targetRoot) : rootDir);
    }

    case "atomic_list_team": {
      const role = getOptionalString(args, "role");
      const platform = getOptionalString(args, "platform");
      return listTeam(rootDir, {
        ...(role ? { role } : {}),
        ...(platform ? { platform } : {})
      });
    }

    default:
      throw new Error(`Unknown tool '${name}'.`);
  }
}
