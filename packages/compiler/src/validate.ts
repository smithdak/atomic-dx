import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type {
  CanonicalPluginManifest,
  DiscoveredPlugin,
  Generation,
  HookEvent,
  Platform,
  Role,
  ValidationIssue
} from "./types.js";

const VALID_PLATFORMS = new Set<Platform>(["sitecore", "optimizely", "umbraco", "universal"]);
const VALID_GENERATIONS = new Set<Generation>(["modern", "legacy", "universal"]);
const VALID_ROLES = new Set<Role>([
  "strategy",
  "ux",
  "ba",
  "architect",
  "dev",
  "qa",
  "commerce",
  "frontend",
  "migration",
  "growth",
  "cloud",
  "data-ai",
  "ops"
]);
const VALID_HOOK_EVENTS = new Set<HookEvent>([
  "SessionStart",
  "UserPromptSubmit",
  "PreToolUse",
  "PostToolUse",
  "Stop",
  "SubagentStop"
]);

const KEBAB_RE = /^[a-z0-9-]+$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/;
const NODE_HOOK_RE = /^node \.\/hooks\/.+\.mjs(?:\s.*)?$/;

async function pathExists(target: string): Promise<boolean> {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function walkManifests(dir: string, acc: string[]): Promise<void> {
  if (!(await pathExists(dir))) return;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkManifests(full, acc);
    } else if (entry.isFile() && entry.name === "plugin.canonical.json") {
      acc.push(full);
    }
  }
}

export async function discoverPlugins(rootDir: string): Promise<DiscoveredPlugin[]> {
  const pluginsRoot = path.join(rootDir, "plugins");
  const manifestPaths: string[] = [];
  await walkManifests(pluginsRoot, manifestPaths);
  manifestPaths.sort((a, b) => a.localeCompare(b));

  const discovered: DiscoveredPlugin[] = [];
  for (const manifestPath of manifestPaths) {
    const raw = await readFile(manifestPath, "utf8");
    const manifest = JSON.parse(raw) as CanonicalPluginManifest;
    const pluginDir = path.dirname(manifestPath);
    const relativePluginDir = path.relative(rootDir, pluginDir).replace(/\\/g, "/");
    const relFromPlugins = path.relative(pluginsRoot, pluginDir).replace(/\\/g, "/");
    const category = relFromPlugins.includes("/") ? relFromPlugins.split("/")[0] : "general";

    discovered.push({
      manifest,
      manifestPath,
      pluginDir,
      relativePluginDir,
      category
    });
  }

  return discovered.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name));
}

function isBoolean(val: unknown): val is boolean {
  return typeof val === "boolean";
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === "string");
}

export async function validatePlugins(plugins: DiscoveredPlugin[]): Promise<ValidationIssue[]> {
  const issues: ValidationIssue[] = [];
  const seenNames = new Map<string, DiscoveredPlugin>();

  for (const item of plugins) {
    const m = item.manifest;
    const pluginId = typeof m?.name === "string" && m.name ? m.name : item.relativePluginDir;

    if (typeof m.name !== "string" || !KEBAB_RE.test(m.name) || m.name.length < 2 || m.name.length > 64) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "name",
        message: "Manifest `name` must be kebab-case (`^[a-z0-9-]+$`), 2-64 chars."
      });
    } else if (seenNames.has(m.name)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "name",
        message: `Duplicate plugin name '${m.name}' (already defined at ${seenNames.get(m.name)!.relativePluginDir}).`
      });
    } else {
      seenNames.set(m.name, item);
    }

    if (typeof m.displayName !== "string" || m.displayName.trim().length < 2) {
      issues.push({ severity: "error", plugin: pluginId, field: "displayName", message: "`displayName` is required." });
    }

    if (typeof m.version !== "string" || !SEMVER_RE.test(m.version)) {
      issues.push({ severity: "error", plugin: pluginId, field: "version", message: "`version` must be semver (e.g. 1.0.0)." });
    }

    if (typeof m.description !== "string" || m.description.trim().length < 10 || m.description.length > 1024) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "description",
        message: "`description` must be 10-1024 characters."
      });
    }

    if (!VALID_PLATFORMS.has(m.platform)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "platform",
        message: "`platform` must be one of sitecore | optimizely | umbraco | universal."
      });
    }

    if (!VALID_GENERATIONS.has(m.generation)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "generation",
        message: "`generation` must be one of modern | legacy | universal."
      });
    }

    if (!isStringArray(m.supportedVersions) || m.supportedVersions.length === 0) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "supportedVersions",
        message: "`supportedVersions` must be a non-empty string array."
      });
    }

    if (!isStringArray(m.conflictsWith)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "conflictsWith",
        message: "`conflictsWith` must be a string array."
      });
    } else if (m.conflictsWith.includes(m.name)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "conflictsWith",
        message: "Plugin cannot list itself in `conflictsWith`."
      });
    }

    if (!Array.isArray(m.roles) || m.roles.length === 0 || m.roles.some((r) => !VALID_ROLES.has(r))) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "roles",
        message: "`roles` must be a non-empty array of valid role identifiers."
      });
    }

    if (!Array.isArray(m.skills) || m.skills.length < 1 || m.skills.length > 3) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "skills",
        message: "`skills` must contain 1 to 3 entries (SkillsBench modularity constraint)."
      });
    } else {
      for (const skill of m.skills) {
        if (!skill || typeof skill.name !== "string" || !KEBAB_RE.test(skill.name)) {
          issues.push({
            severity: "error",
            plugin: pluginId,
            field: "skills",
            message: `Skill name '${skill?.name ?? ""}' must be kebab-case.`
          });
          continue;
        }
        if (typeof skill.path !== "string" || !skill.path) {
          issues.push({
            severity: "error",
            plugin: pluginId,
            field: "skills",
            message: `Skill '${skill.name}' is missing 'path'.`
          });
          continue;
        }
        const skillDir = path.resolve(item.pluginDir, skill.path);
        const skillMd = path.join(skillDir, "SKILL.md");
        if (!(await pathExists(skillMd))) {
          issues.push({
            severity: "error",
            plugin: pluginId,
            field: "skills",
            message: `Missing SKILL.md for skill '${skill.name}' at ${skill.path}/SKILL.md.`
          });
        }
      }
    }

    if (!Array.isArray(m.hooks)) {
      issues.push({ severity: "error", plugin: pluginId, field: "hooks", message: "`hooks` must be an array." });
    } else {
      for (const hook of m.hooks) {
        if (!hook || !VALID_HOOK_EVENTS.has(hook.event)) {
          issues.push({
            severity: "error",
            plugin: pluginId,
            field: "hooks",
            message: `Invalid hook event '${hook?.event ?? ""}'.`
          });
        }
        if (typeof hook?.command !== "string" || !NODE_HOOK_RE.test(hook.command)) {
          issues.push({
            severity: "error",
            plugin: pluginId,
            field: "hooks",
            message: `Hook command '${hook?.command ?? ""}' must start with 'node ./hooks/<file>.mjs'.`
          });
        } else {
          const scriptRel = hook.command.replace(/^node\s+/, "").trim().split(/\s+/)[0];
          const scriptAbs = path.resolve(item.pluginDir, scriptRel);
          if (!(await pathExists(scriptAbs))) {
            issues.push({
              severity: "error",
              plugin: pluginId,
              field: "hooks",
              message: `Hook script does not exist: ${scriptRel}`
            });
          }
        }
      }
    }

    if (!m.mcpServers || typeof m.mcpServers !== "object" || Array.isArray(m.mcpServers)) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "mcpServers",
        message: "`mcpServers` must be an object map."
      });
    }

    const cap = m.capabilities;
    if (
      !cap ||
      !isBoolean(cap.untrustedExternalInput) ||
      !isBoolean(cap.externalNetworkEgress) ||
      !isBoolean(cap.broadFilesystemRead) ||
      !isStringArray(cap.secrets) ||
      !isBoolean(cap.humanApprovalRequired)
    ) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "capabilities",
        message:
          "`capabilities` must define booleans `untrustedExternalInput`, `externalNetworkEgress`, `broadFilesystemRead`, `humanApprovalRequired`, and string[] `secrets`."
      });
    } else if (
      cap.untrustedExternalInput &&
      (cap.secrets.length > 0 || cap.broadFilesystemRead) &&
      cap.externalNetworkEgress &&
      !cap.humanApprovalRequired
    ) {
      issues.push({
        severity: "error",
        plugin: pluginId,
        field: "capabilities",
        message:
          "Toxic-Flow policy violation: untrustedExternalInput + sensitive assets (secrets/broadFilesystemRead) + externalNetworkEgress requires humanApprovalRequired: true."
      });
    }

    if (m.suggestedPrompts !== undefined) {
      if (!isStringArray(m.suggestedPrompts) || m.suggestedPrompts.length > 3) {
        issues.push({
          severity: "error",
          plugin: pluginId,
          field: "suggestedPrompts",
          message: "`suggestedPrompts` may contain at most 3 strings."
        });
      }
    }
  }

  // Cross-plugin conflictsWith symmetry & modern-vs-legacy bleed check
  for (const item of plugins) {
    const m = item.manifest;
    if (!Array.isArray(m.conflictsWith)) continue;

    for (const conflictName of m.conflictsWith) {
      const target = seenNames.get(conflictName);
      if (target && Array.isArray(target.manifest.conflictsWith)) {
        if (!target.manifest.conflictsWith.includes(m.name)) {
          issues.push({
            severity: "error",
            plugin: m.name,
            field: "conflictsWith",
            message: `Asymmetric conflictsWith: '${m.name}' conflicts with '${conflictName}', but '${conflictName}' does not list '${m.name}'.`
          });
        }
      }
    }

    if (m.platform !== "universal" && (m.generation === "modern" || m.generation === "legacy")) {
      const opposite = m.generation === "modern" ? "legacy" : "modern";
      for (const other of plugins) {
        if (
          other.manifest.name !== m.name &&
          other.manifest.platform === m.platform &&
          other.manifest.generation === opposite
        ) {
          if (!m.conflictsWith.includes(other.manifest.name)) {
            issues.push({
              severity: "error",
              plugin: m.name,
              field: "conflictsWith",
              message: `Modern/legacy separation violation: '${m.name}' (${m.platform}/${m.generation}) must declare '${other.manifest.name}' (${other.manifest.platform}/${opposite}) in conflictsWith.`
            });
          }
        }
      }
    }
  }

  return issues;
}
