import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { discoverPlugins, PACK_TEMPLATES, resolvePacks, type PackDefinition } from "@atomic-dx/compiler";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_SLUG_RE = /^[a-z0-9-]+$/;

export interface RegistryPluginRecord {
  name: string;
  displayName: string;
  version: string;
  description: string;
  platform: string;
  generation: string;
  supportedVersions?: string[];
  conflictsWith?: string[];
  roles: string[];
  skills: string[];
  agents: string[];
  hookCount?: number;
  capabilities?: Record<string, unknown>;
  source?: string;
}

export interface RegistryDocument {
  schemaVersion: string;
  generatedAt: string;
  pluginCount: number;
  targets: string[];
  plugins: RegistryPluginRecord[];
}

export interface PacksDocument {
  schemaVersion: string;
  generatedAt: string;
  packCount: number;
  packs: PackDefinition[];
}

export function toLf(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export async function writeTextLf(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const normalized = toLf(content);
  await writeFile(filePath, normalized.endsWith("\n") ? normalized : `${normalized}\n`, "utf8");
}

async function searchUpForWorkspace(startDir: string): Promise<string | null> {
  let current = path.resolve(startDir);
  while (true) {
    try {
      await access(path.join(current, "pnpm-workspace.yaml"));
      return current;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) {
        return null;
      }
      current = parent;
    }
  }
}

/**
 * Resolves the atomic-dx repository root from explicit arg, ATOMIC_DX_ROOT, cwd, or package location.
 */
export async function findWorkspaceRoot(startDir?: string): Promise<string> {
  if (startDir) {
    const fromStart = await searchUpForWorkspace(startDir);
    if (fromStart) return fromStart;
    return path.resolve(startDir);
  }
  if (process.env.ATOMIC_DX_ROOT) {
    const fromEnv = await searchUpForWorkspace(process.env.ATOMIC_DX_ROOT);
    if (fromEnv) return fromEnv;
  }
  const fromCwd = await searchUpForWorkspace(process.cwd());
  if (fromCwd) return fromCwd;
  const fromPkg = await searchUpForWorkspace(__dirname);
  if (fromPkg) return fromPkg;
  return path.resolve(process.cwd());
}

export async function loadRegistry(rootDir: string): Promise<RegistryDocument> {
  try {
    const raw = await readFile(path.join(rootDir, "registry.json"), "utf8");
    return JSON.parse(raw) as RegistryDocument;
  } catch {
    const plugins = await discoverPlugins(rootDir);
    return {
      schemaVersion: "1.0.0",
      generatedAt: new Date().toISOString(),
      pluginCount: plugins.length,
      targets: ["skills-sh", "antigravity", "claude-code", "cursor", "codex", "gemini-cli"],
      plugins: plugins.map((p) => ({
        name: p.manifest.name,
        displayName: p.manifest.displayName,
        version: p.manifest.version,
        description: p.manifest.description,
        platform: p.manifest.platform,
        generation: p.manifest.generation,
        supportedVersions: p.manifest.supportedVersions,
        conflictsWith: p.manifest.conflictsWith,
        roles: p.manifest.roles,
        skills: p.manifest.skills.map((s) => s.name),
        agents: (p.manifest.agents ?? []).map((a) => a.name),
        hookCount: p.manifest.hooks.length,
        capabilities: {
          humanApprovalRequired: p.manifest.capabilities.humanApprovalRequired,
          externalNetworkEgress: p.manifest.capabilities.externalNetworkEgress,
          readOnly: p.manifest.capabilities.readOnly ?? false
        },
        source: p.relativePluginDir
      }))
    };
  }
}

export async function loadPacks(rootDir: string): Promise<PacksDocument> {
  try {
    const raw = await readFile(path.join(rootDir, "packs.json"), "utf8");
    const parsed = JSON.parse(raw) as PacksDocument;
    if (Array.isArray(parsed.packs) && parsed.packs.length >= PACK_TEMPLATES.length) {
      return parsed;
    }
  } catch {
    // Fallback to live pack resolution when packs.json is missing or stale
  }
  const plugins = await discoverPlugins(rootDir);
  const { packs } = resolvePacks(plugins);
  return {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    packCount: packs.length,
    packs
  };
}

function buildInstallCommands(pack: PackDefinition, skillsMap: Map<string, string[]>): Record<string, string[]> {
  const plugins = pack.plugins;
  return {
    antigravity: plugins.map((p) => `cp -r ./dist/antigravity/plugins/${p} ~/.gemini/antigravity/plugins/${p}`),
    "claude-code": [
      "claude plugin marketplace add ./dist/claude-code",
      ...plugins.map((p) => `claude plugin install ${p}@atomic-dx`)
    ],
    cursor: [
      "# Register ./dist/cursor/.cursor-plugin/marketplace.json or install per plugin:",
      ...plugins.map((p) => `cp -r ./dist/cursor/plugins/${p} .cursor/plugins/${p}`)
    ],
    codex: [
      "# Register ./dist/codex/.agents/plugins/marketplace.json or install per plugin:",
      ...plugins.map((p) => `cp -r ./dist/codex/plugins/${p} .agents/plugins/${p}`)
    ],
    "gemini-cli": plugins.map((p) => `gemini extensions install ./dist/gemini-cli/plugins/${p}`),
    "skills-sh": plugins.flatMap((p) =>
      (skillsMap.get(p) ?? []).map((s) => `npx skills add ./dist/skills-sh --skill ${s}`)
    )
  };
}

function buildClientPackRules(pack: PackDefinition): string[] {
  const rules: string[] = [
    `- Active Pack: \`${pack.id}\` (${pack.displayName})`,
    `- Platform / Generation: \`${pack.platform}\` / \`${pack.generation}\``,
    `- Active Plugins: ${pack.plugins.join(", ")}`
  ];

  if (pack.platform === "sitecore" && pack.generation === "modern") {
    rules.push("- SitecoreAI Guardrail: Use `@sitecore-content-sdk/nextjs` (1.x+); never introduce `@sitecore-jss/*`, `Sitecore.Mvc`, or `Glass.Mapper`.");
  } else if (pack.platform === "sitecore" && pack.generation === "legacy") {
    rules.push("- Sitecore Legacy Guardrail: Scope maintenance to Helix / XP 9-10.4 (`net48`, MVC, SXA, JSS); do not mix modern `dxc-sitecore` plugins into this workspace.");
  } else if (pack.platform === "optimizely" && pack.generation === "modern") {
    rules.push("- Optimizely Modern Guardrail: Target CMS 13 (`.NET 10`), Optimizely Graph, and `System.Text.Json`; never introduce `EPiServer.Find` or `BinaryFormatter`.");
  } else if (pack.platform === "optimizely" && pack.generation === "legacy") {
    rules.push("- Optimizely Legacy Guardrail: Scope stabilization to CMS 11/12 and `EPiServer.Find` remediation; do not mix `dxc-optimizely` modern plugins.");
  } else if (pack.platform === "umbraco" && pack.generation === "modern") {
    rules.push("- Umbraco 17 LTS Guardrail: Target `.NET 10`, Bellissima Lit (`UmbLitElement`), and `umbraco-package.json`; never introduce `angular.module('umbraco')`.");
  } else if (pack.platform === "umbraco" && pack.generation === "legacy") {
    rules.push("- Umbraco Legacy Guardrail: Scope maintenance to Umbraco 8/10/13 LTS (`App_Plugins` AngularJS inventory & EOL triage); do not mix modern `dxc-umbraco`.");
  } else if (pack.generation === "bridge") {
    rules.push("- Migration Bridge Guardrail: Treat legacy APIs as source-only inputs and emit modern target-state artifacts.");
  }

  return rules;
}

function buildClientAgentsMd(
  clientSlug: string,
  pack: PackDefinition,
  commands: Record<string, string[]>
): string {
  const lines: string[] = [
    `# AGENTS.md — ${clientSlug} (${pack.displayName})`,
    "",
    "Client workspace initialized by `atomic-dx` with strict client isolation enabled.",
    "",
    "## Client Workspace Isolation (`atomic-secops`)",
    "",
    `- \`clientSlug\`: \`${clientSlug}\``,
    "- `strictClientIsolation`: `true`",
    "- `allowedWorkspaceRoot`: `.`",
    "- Never read, write, or traverse (`../`) into sibling client folders or paths outside this workspace root.",
    "- Never read or emit `.env*`, `.ssh`, private keys, cloud credentials, or raw payment card numbers (PANs).",
    "",
    "## Pack & Platform Rules",
    "",
    ...buildClientPackRules(pack),
    "",
    "## Configured Runtime Installation",
    ""
  ];

  for (const [rt, cmds] of Object.entries(commands)) {
    lines.push(`### ${rt}`);
    lines.push("```bash");
    for (const cmd of cmds) {
      lines.push(cmd);
    }
    lines.push("```");
    lines.push("");
  }

  return lines.join("\n");
}

export async function initClientWorkspace(
  rootDir: string,
  input: { clientSlug: string; packId: string; targetDir: string }
): Promise<{
  ok: true;
  clientSlug: string;
  pack: string;
  plugins: string[];
  targetDir: string;
  filesWritten: string[];
}> {
  if (!CLIENT_SLUG_RE.test(input.clientSlug)) {
    throw new Error("Invalid clientSlug. Expected lowercase kebab-case matching ^[a-z0-9-]+$.");
  }

  const [packsDoc, registryDoc] = await Promise.all([loadPacks(rootDir), loadRegistry(rootDir)]);
  const pack = packsDoc.packs.find((p) => p.id === input.packId);
  if (!pack) {
    throw new Error(`Unknown packId '${input.packId}'.`);
  }

  const skillsMap = new Map<string, string[]>();
  for (const p of registryDoc.plugins) {
    skillsMap.set(p.name, p.skills);
  }

  const absTargetDir = path.resolve(rootDir, input.targetDir);
  const generatedAt = new Date().toISOString();
  const installCommands = buildInstallCommands(pack, skillsMap);

  const atomicDxJson = {
    schemaVersion: "1.0.0",
    clientSlug: input.clientSlug,
    pack: pack.id,
    plugins: pack.plugins,
    allowedWorkspaceRoot: ".",
    strictClientIsolation: true,
    generatedAt
  };

  const agentsPluginsJson = {
    schemaVersion: "1.0.0",
    clientSlug: input.clientSlug,
    pack: pack.id,
    displayName: pack.displayName,
    platform: pack.platform,
    generation: pack.generation,
    runtime: "all",
    plugins: pack.plugins,
    installCommands,
    generatedAt
  };

  await writeTextLf(path.join(absTargetDir, ".atomic-dx.json"), JSON.stringify(atomicDxJson, null, 2));
  await writeTextLf(path.join(absTargetDir, ".agents", "plugins.json"), JSON.stringify(agentsPluginsJson, null, 2));
  await writeTextLf(path.join(absTargetDir, "AGENTS.md"), buildClientAgentsMd(input.clientSlug, pack, installCommands));

  return {
    ok: true,
    clientSlug: input.clientSlug,
    pack: pack.id,
    plugins: pack.plugins,
    targetDir: absTargetDir,
    filesWritten: [".atomic-dx.json", ".agents/plugins.json", "AGENTS.md"]
  };
}
