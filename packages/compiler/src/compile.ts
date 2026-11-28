import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { resolvePacks } from "./packs.js";
import type { CanonicalPluginManifest, CompileResult, DiscoveredPlugin, HookEntry, HookEvent } from "./types.js";
import { discoverPlugins, validatePlugins } from "./validate.js";

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".mdc",
  ".mjs",
  ".js",
  ".ts",
  ".json",
  ".yml",
  ".yaml",
  ".txt",
  ".css",
  ".html",
  ".svg",
  ".xml",
  ".sh"
]);

function toLf(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

async function writeTextLf(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const normalized = toLf(content);
  await writeFile(filePath, normalized.endsWith("\n") ? normalized : `${normalized}\n`, "utf8");
}

async function writeJsonLf(filePath: string, data: unknown): Promise<void> {
  await writeTextLf(filePath, JSON.stringify(data, null, 2));
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await readdir(target);
    return true;
  } catch {
    return false;
  }
}

async function fileExists(target: string): Promise<boolean> {
  try {
    await readFile(target);
    return true;
  } catch {
    return false;
  }
}

async function copyDirLf(srcDir: string, destDir: string, skipDirs: Set<string> = new Set()): Promise<void> {
  if (!(await pathExists(srcDir))) return;
  await mkdir(destDir, { recursive: true });
  const entries = await readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (skipDirs.has(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirLf(srcPath, destPath, skipDirs);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext)) {
        const text = await readFile(srcPath, "utf8");
        await writeTextLf(destPath, text);
      } else {
        await mkdir(path.dirname(destPath), { recursive: true });
        await copyFile(srcPath, destPath);
      }
    }
  }
}

function buildAntigravityPluginJson(m: CanonicalPluginManifest): Record<string, unknown> {
  const out: Record<string, unknown> = {
    name: m.name,
    displayName: m.displayName,
    description: m.description,
    version: m.version
  };
  if (m.logo !== undefined) out.logo = m.logo;
  if (m.suggestedPrompts !== undefined) out.suggestedPrompts = m.suggestedPrompts.slice(0, 3);
  if (m.author !== undefined) out.author = m.author;
  if (m.homepage !== undefined) out.homepage = m.homepage;
  if (m.repository !== undefined) out.repository = m.repository;
  if (m.disabled !== undefined) out.disabled = m.disabled;
  return out;
}

function toClaudeHooksJson(hooks: HookEntry[]): Record<string, unknown> {
  const grouped: Record<string, Array<{ matcher?: string; hooks: Array<{ type: "command"; command: string; timeout?: number }> }>> = {};
  for (const h of hooks) {
    const rewrittenCmd = h.command.replace(/\.\/hooks\//g, "${CLAUDE_PLUGIN_ROOT}/hooks/");
    const entry: { matcher?: string; hooks: Array<{ type: "command"; command: string; timeout?: number }> } = {
      hooks: [
        {
          type: "command",
          command: rewrittenCmd,
          ...(h.timeoutMs ? { timeout: Math.ceil(h.timeoutMs / 1000) } : {})
        }
      ]
    };
    if (h.matcher) entry.matcher = h.matcher;
    grouped[h.event] ??= [];
    grouped[h.event].push(entry);
  }
  return { hooks: grouped };
}

const TOOL_HOOK_EVENTS = new Set<HookEvent>(["PreToolUse", "PostToolUse"]);

function toAntigravityHooksJson(pluginName: string, hooks: HookEntry[]): Record<string, unknown> {
  const events: Record<string, unknown[]> = {};
  for (const h of hooks) {
    const handler: { type: "command"; command: string; timeout?: number } = {
      type: "command",
      command: h.command,
      ...(h.timeoutMs ? { timeout: Math.ceil(h.timeoutMs / 1000) } : {})
    };
    events[h.event] ??= [];
    if (TOOL_HOOK_EVENTS.has(h.event)) {
      events[h.event].push({
        matcher: h.matcher ?? "*",
        hooks: [handler]
      });
    } else {
      events[h.event].push(handler);
    }
  }
  return {
    [`${pluginName}-hooks`]: events
  };
}

function prefixMcpServers(pluginName: string, mcpServers: CanonicalPluginManifest["mcpServers"]): Record<string, unknown> {
  const prefixed: Record<string, unknown> = {};
  for (const [key, cfg] of Object.entries(mcpServers)) {
    const prefixedKey = key.startsWith(`${pluginName}-`) ? key : `${pluginName}-${key}`;
    prefixed[prefixedKey] = cfg;
  }
  return prefixed;
}

function rewriteClaudeMcpServers(mcpServers: CanonicalPluginManifest["mcpServers"]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, cfg] of Object.entries(mcpServers)) {
    const cloned = { ...cfg };
    if (Array.isArray(cloned.args)) {
      cloned.args = cloned.args.map((arg) => (arg.startsWith("./") ? `\${CLAUDE_PLUGIN_ROOT}/${arg.slice(2)}` : arg));
    }
    out[key] = cloned;
  }
  return out;
}

async function resolveRulesMarkdown(plugin: DiscoveredPlugin): Promise<string> {
  const rulesAgentsPath = path.join(plugin.pluginDir, "rules", "AGENTS.md");
  if (await fileExists(rulesAgentsPath)) {
    return readFile(rulesAgentsPath, "utf8");
  }
  const m = plugin.manifest;
  const conflictLine =
    m.conflictsWith.length > 0 ? `- Conflicts With (do not mix): ${m.conflictsWith.join(", ")}\n` : "";
  return [
    `# ${m.displayName} Rules`,
    "",
    `- Platform: \`${m.platform}\` | Generation: \`${m.generation}\``,
    `- Supported Versions: ${m.supportedVersions.join(", ")}`,
    conflictLine.trimEnd(),
    "",
    m.description
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");
}

async function resolvePluginAgents(plugin: DiscoveredPlugin): Promise<string[]> {
  const names = new Set<string>();
  if (Array.isArray(plugin.manifest.agents)) {
    for (const agent of plugin.manifest.agents) {
      if (agent?.name) names.add(agent.name);
    }
  }
  const agentsDir = path.join(plugin.pluginDir, "agents");
  if (await pathExists(agentsDir)) {
    const entries = await readdir(agentsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
        names.add(entry.name.replace(/\.md$/i, ""));
      }
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

async function compilePluginSkills(plugin: DiscoveredPlugin, skillsOutDir: string): Promise<void> {
  for (const skill of plugin.manifest.skills) {
    const srcSkillDir = path.resolve(plugin.pluginDir, skill.path);
    const destSkillDir = path.join(skillsOutDir, skill.name);
    await copyDirLf(srcSkillDir, destSkillDir);
  }
}

export async function compileAll(rootDir: string, options: { clean?: boolean } = {}): Promise<CompileResult> {
  const clean = options.clean ?? true;
  const distDir = path.join(rootDir, "dist");
  const targets = [
    "skills-sh",
    "antigravity",
    "claude-code",
    "cursor",
    "codex",
    "gemini-cli"
  ];

  const plugins = await discoverPlugins(rootDir);
  const validationIssues = await validatePlugins(plugins);
  const { packs, issues: packIssues } = resolvePacks(plugins);
  const allIssues = [...validationIssues, ...packIssues];
  const errors = allIssues.filter((i) => i.severity === "error");
  const warnings = allIssues.filter((i) => i.severity === "warning");

  if (clean) {
    await rm(distDir, { recursive: true, force: true });
  }
  await mkdir(distDir, { recursive: true });

  const registryPath = path.join(rootDir, "registry.json");
  const packsPath = path.join(rootDir, "packs.json");

  if (errors.length > 0) {
    return {
      ok: false,
      pluginsCompiled: 0,
      targets,
      errors,
      warnings,
      packs,
      registryPath,
      packsPath
    };
  }

  const skillsShRoot = path.join(distDir, "skills-sh", "skills");
  const antigravityRoot = path.join(distDir, "antigravity", "plugins");
  const claudeRoot = path.join(distDir, "claude-code");
  const cursorRoot = path.join(distDir, "cursor");
  const codexRoot = path.join(distDir, "codex");
  const geminiRoot = path.join(distDir, "gemini-cli", "plugins");

  await mkdir(skillsShRoot, { recursive: true });
  await mkdir(antigravityRoot, { recursive: true });
  await mkdir(path.join(claudeRoot, ".claude-plugin"), { recursive: true });
  await mkdir(path.join(claudeRoot, "plugins"), { recursive: true });
  await mkdir(path.join(cursorRoot, ".cursor-plugin"), { recursive: true });
  await mkdir(path.join(cursorRoot, "plugins"), { recursive: true });
  await mkdir(path.join(codexRoot, ".agents", "plugins"), { recursive: true });
  await mkdir(path.join(codexRoot, "plugins"), { recursive: true });
  await mkdir(geminiRoot, { recursive: true });

  const marketplaceEntriesClaude: Array<Record<string, unknown>> = [];
  const marketplaceEntriesCursor: Array<Record<string, unknown>> = [];
  const marketplaceEntriesCodex: Array<Record<string, unknown>> = [];

  for (const plugin of plugins) {
    const m = plugin.manifest;
    const hasHooks = m.hooks.length > 0;
    const hasMcp = Object.keys(m.mcpServers).length > 0;
    const rulesContent = await resolveRulesMarkdown(plugin);
    const hasAgentsDir = await pathExists(path.join(plugin.pluginDir, "agents"));
    const hasHooksDir = await pathExists(path.join(plugin.pluginDir, "hooks"));
    const hasAssetsDir = await pathExists(path.join(plugin.pluginDir, "assets"));

    // 1. skills.sh
    await compilePluginSkills(plugin, skillsShRoot);

    // 2. Antigravity
    const agDir = path.join(antigravityRoot, m.name);
    await writeJsonLf(path.join(agDir, "plugin.json"), buildAntigravityPluginJson(m));
    if (hasHooks) {
      await writeJsonLf(path.join(agDir, "hooks.json"), toAntigravityHooksJson(m.name, m.hooks));
    }
    if (hasHooksDir) {
      await copyDirLf(path.join(plugin.pluginDir, "hooks"), path.join(agDir, "hooks"));
    }
    if (hasAssetsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "assets"), path.join(agDir, "assets"));
    }
    if (hasMcp) {
      await writeJsonLf(path.join(agDir, "mcp_config.json"), {
        mcpServers: prefixMcpServers(m.name, m.mcpServers)
      });
    }
    await writeTextLf(path.join(agDir, "rules", "AGENTS.md"), rulesContent);
    await compilePluginSkills(plugin, path.join(agDir, "skills"));
    if (hasAgentsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "agents"), path.join(agDir, "agents"));
    }

    // 3. Claude Code
    const ccDir = path.join(claudeRoot, "plugins", m.name);
    const ccManifest: Record<string, unknown> = {
      name: m.name,
      version: m.version,
      description: m.description,
      ...(m.author ? { author: m.author } : {}),
      ...(m.homepage ? { homepage: m.homepage } : {}),
      ...(m.repository ? { repository: m.repository } : {}),
      ...(hasHooks ? { hooks: "./hooks/hooks.json" } : {}),
      ...(hasMcp ? { mcpServers: "./.mcp.json" } : {})
    };
    await writeJsonLf(path.join(ccDir, ".claude-plugin", "plugin.json"), ccManifest);
    if (hasHooksDir) {
      await copyDirLf(path.join(plugin.pluginDir, "hooks"), path.join(ccDir, "hooks"));
    }
    if (hasAssetsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "assets"), path.join(ccDir, "assets"));
    }
    if (hasHooks) {
      await writeJsonLf(path.join(ccDir, "hooks", "hooks.json"), toClaudeHooksJson(m.hooks));
    }
    if (hasMcp) {
      await writeJsonLf(path.join(ccDir, ".mcp.json"), {
        mcpServers: rewriteClaudeMcpServers(m.mcpServers)
      });
    }
    await compilePluginSkills(plugin, path.join(ccDir, "skills"));
    if (hasAgentsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "agents"), path.join(ccDir, "agents"));
    }
    marketplaceEntriesClaude.push({
      name: m.name,
      source: `./plugins/${m.name}`,
      description: m.description,
      version: m.version
    });

    // 4. Cursor
    const curDir = path.join(cursorRoot, "plugins", m.name);
    await writeJsonLf(path.join(curDir, ".cursor-plugin", "plugin.json"), {
      name: m.name,
      displayName: m.displayName,
      version: m.version,
      description: m.description,
      ...(m.author ? { author: m.author } : {}),
      ...(m.homepage ? { homepage: m.homepage } : {}),
      ...(m.repository ? { repository: m.repository } : {})
    });
    const mdcHeader = [
      "---",
      `description: ${JSON.stringify(m.description)}`,
      "alwaysApply: true",
      "---",
      "",
      rulesContent
    ].join("\n");
    await writeTextLf(path.join(curDir, ".cursor", "rules", `${m.name}.mdc`), mdcHeader);
    await compilePluginSkills(plugin, path.join(curDir, "skills"));
    if (hasHooksDir) {
      await copyDirLf(path.join(plugin.pluginDir, "hooks"), path.join(curDir, "hooks"));
    }
    if (hasAssetsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "assets"), path.join(curDir, "assets"));
    }
    if (hasMcp) {
      await writeJsonLf(path.join(curDir, "mcp.json"), { mcpServers: m.mcpServers });
    }
    marketplaceEntriesCursor.push({
      name: m.name,
      source: `./plugins/${m.name}`,
      description: m.description,
      version: m.version
    });

    // 5. Codex
    const codexDir = path.join(codexRoot, "plugins", m.name);
    await writeJsonLf(path.join(codexDir, "plugin.json"), {
      name: m.name,
      displayName: m.displayName,
      version: m.version,
      description: m.description,
      ...(m.author ? { author: m.author } : {}),
      ...(m.homepage ? { homepage: m.homepage } : {}),
      ...(m.repository ? { repository: m.repository } : {}),
      extensions: {
        "com.openai": {
          platform: m.platform,
          generation: m.generation,
          supportedVersions: m.supportedVersions,
          conflictsWith: m.conflictsWith,
          roles: m.roles,
          capabilities: m.capabilities
        }
      }
    });
    await compilePluginSkills(plugin, path.join(codexDir, "skills"));
    if (hasHooksDir) {
      await copyDirLf(path.join(plugin.pluginDir, "hooks"), path.join(codexDir, "hooks"));
    }
    if (hasAssetsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "assets"), path.join(codexDir, "assets"));
    }
    if (hasMcp) {
      await writeJsonLf(path.join(codexDir, ".mcp.json"), { mcpServers: m.mcpServers });
    }
    marketplaceEntriesCodex.push({
      name: m.name,
      source: `./plugins/${m.name}`,
      description: m.description,
      version: m.version
    });

    // 6. Gemini CLI
    const gemDir = path.join(geminiRoot, m.name);
    await writeTextLf(path.join(gemDir, "GEMINI.md"), rulesContent);
    await writeJsonLf(path.join(gemDir, "gemini-extension.json"), {
      name: m.name,
      version: m.version,
      description: m.description,
      contextFileName: "GEMINI.md",
      ...(hasMcp ? { mcpServers: m.mcpServers } : {})
    });
    if (hasAssetsDir) {
      await copyDirLf(path.join(plugin.pluginDir, "assets"), path.join(gemDir, "assets"));
    }
    await compilePluginSkills(plugin, path.join(gemDir, ".agents", "skills"));
  }

  await writeJsonLf(path.join(claudeRoot, ".claude-plugin", "marketplace.json"), {
    name: "atomic-dx",
    owner: { name: "atomic-dx" },
    plugins: marketplaceEntriesClaude
  });
  await writeJsonLf(path.join(cursorRoot, ".cursor-plugin", "marketplace.json"), {
    name: "atomic-dx",
    plugins: marketplaceEntriesCursor
  });
  await writeJsonLf(path.join(codexRoot, ".agents", "plugins", "marketplace.json"), {
    name: "atomic-dx",
    plugins: marketplaceEntriesCodex
  });

  // Root registry.json and packs.json
  const registryPlugins = await Promise.all(
    plugins.map(async (p) => ({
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
      agents: await resolvePluginAgents(p),
      hookCount: p.manifest.hooks.length,
      capabilities: {
        humanApprovalRequired: p.manifest.capabilities.humanApprovalRequired,
        externalNetworkEgress: p.manifest.capabilities.externalNetworkEgress,
        readOnly: p.manifest.capabilities.readOnly ?? false
      },
      source: p.relativePluginDir
    }))
  );

  const registry = {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    pluginCount: plugins.length,
    targets,
    plugins: registryPlugins
  };

  const packsOutput = {
    schemaVersion: "1.0.0",
    generatedAt: registry.generatedAt,
    packCount: packs.length,
    packs
  };

  await writeJsonLf(registryPath, registry);
  await writeJsonLf(packsPath, packsOutput);

  return {
    ok: true,
    pluginsCompiled: plugins.length,
    targets,
    errors,
    warnings,
    packs,
    registryPath,
    packsPath
  };
}
