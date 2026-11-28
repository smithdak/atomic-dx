#!/usr/bin/env node
import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const ALLOWED_ANTIGRAVITY_KEYS = new Set([
  "name",
  "displayName",
  "description",
  "version",
  "logo",
  "suggestedPrompts",
  "author",
  "homepage",
  "repository",
  "disabled"
]);

const TOOL_HOOK_EVENTS = new Set(["PreToolUse", "PostToolUse"]);
const STALE_PACK_RE = /(?<![a-z0-9-])sitecore-xp(?![a-z0-9-])/;

function assert(cond, message) {
  if (!cond) {
    throw new Error(message);
  }
}

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function walkFiles(dir, acc = []) {
  if (!(await exists(dir))) return acc;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function runNode(scriptRelPath, args = [], stdinText = null) {
  return new Promise((resolve, reject) => {
    const absScript = path.resolve(rootDir, scriptRelPath);
    const child = spawn(process.execPath, [absScript, ...args], {
      cwd: rootDir,
      stdio: ["pipe", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d) => {
      stdout += d;
    });
    child.stderr.on("data", (d) => {
      stderr += d;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code: code ?? 1, stdout: stdout.trim(), stderr: stderr.trim() });
    });
    if (stdinText !== null) {
      child.stdin.write(stdinText);
    }
    child.stdin.end();
  });
}

async function checkNoStaleSitecoreXp() {
  const filesToScan = [
    ...(await walkFiles(path.join(rootDir, "plugins"))),
    ...(await walkFiles(path.join(rootDir, "packages"))),
    ...(await walkFiles(path.join(rootDir, "traces"))),
    path.join(rootDir, "README.md"),
    path.join(rootDir, "packs.json"),
    path.join(rootDir, "registry.json"),
    path.join(rootDir, "benchmarks", "scorecard.json"),
    path.join(rootDir, "benchmarks", "scorecard.html")
  ];

  for (const file of filesToScan) {
    if (!(await exists(file))) continue;
    const rel = path.relative(rootDir, file).replace(/\\/g, "/");
    const raw = await readFile(file, "utf8");

    assert(!raw.includes("dxc-sitecore-xp"), `Stale 'dxc-sitecore-xp' reference found in ${rel}`);

    if (rel.endsWith("/plugin.canonical.json")) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.packs)) {
        assert(!parsed.packs.includes("sitecore-xp"), `Stale 'sitecore-xp' pack declaration in ${rel}`);
      }
      // Strip capabilities.tags when checking for stale pack references
      const clone = { ...parsed };
      if (clone.capabilities && typeof clone.capabilities === "object") {
        clone.capabilities = { ...clone.capabilities, tags: [] };
      }
      assert(
        !STALE_PACK_RE.test(JSON.stringify(clone)),
        `Stale 'sitecore-xp' pack reference found in ${rel}`
      );
      continue;
    }

    assert(!STALE_PACK_RE.test(raw), `Stale 'sitecore-xp' reference found in ${rel}`);
  }

  const packsJson = JSON.parse(await readFile(path.join(rootDir, "packs.json"), "utf8"));
  const packIds = new Set((packsJson.packs ?? []).map((p) => p.id));
  assert(!packIds.has("sitecore-xp"), "packs.json still contains 'sitecore-xp'");
  assert(packIds.has("sitecore-legacy"), "packs.json is missing 'sitecore-legacy'");
}

async function checkFixtureDetection() {
  const detectUrl = pathToFileURL(path.join(rootDir, "packages", "cli", "dist", "detect.js")).href;
  const { detectProject } = await import(detectUrl);

  const expectedFixtures = [
    { dir: "sitecore-xp-10-4", platform: "sitecore", generation: "legacy", recommendedPack: "sitecore-legacy" },
    { dir: "sitecore-ai-content-sdk", platform: "sitecore", generation: "modern", recommendedPack: "sitecore" },
    { dir: "optimizely-cms12-find", platform: "optimizely", generation: "legacy", recommendedPack: "optimizely-legacy" },
    { dir: "optimizely-cms13-graph", platform: "optimizely", generation: "modern", recommendedPack: "optimizely" },
    { dir: "umbraco-13-eol", platform: "umbraco", generation: "legacy", recommendedPack: "umbraco-legacy" },
    { dir: "umbraco-17-bellissima", platform: "umbraco", generation: "modern", recommendedPack: "umbraco" }
  ];

  for (const exp of expectedFixtures) {
    const res = await detectProject(path.join(rootDir, "benchmarks", "fixtures", exp.dir));
    assert(
      res.platform === exp.platform &&
        res.generation === exp.generation &&
        res.recommendedPack === exp.recommendedPack,
      `Fixture ${exp.dir} detected {${res.platform}, ${res.generation}, ${res.recommendedPack}} expected {${exp.platform}, ${exp.generation}, ${exp.recommendedPack}}`
    );
  }
}

async function checkPreToolUseHooks() {
  const hookTests = [
    {
      name: "atomic-secops",
      script: "plugins/core/atomic-secops/hooks/client-isolation-guard.mjs",
      denyInput: { toolCall: { name: "read_file", args: { path: ".env.production" } } },
      allowInput: { toolCall: { name: "read_file", args: { path: "src/index.ts" } } }
    },
    {
      name: "dxc-sitecore",
      script: "plugins/platforms/sitecore/dxc-sitecore/hooks/guard-modern-sitecore.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "import { Layout } from '@sitecore-jss/sitecore-jss-nextjs';" } } },
      allowInput: { toolCall: { name: "write_file", args: { content: "import { SitecoreClient } from '@sitecore-content-sdk/nextjs';" } } }
    },
    {
      name: "dxc-optimizely",
      script: "plugins/platforms/optimizely/dxc-optimizely/hooks/guard-modern-optimizely.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "using EPiServer.Find;" } } },
      allowInput: { toolCall: { name: "write_file", args: { content: "using Optimizely.Graph.Client;" } } }
    },
    {
      name: "dxc-umbraco",
      script: "plugins/platforms/umbraco/dxc-umbraco/hooks/guard-modern-umbraco.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "angular.module('umbraco').controller('LegacyCtrl', () => {});" } } },
      allowInput: { toolCall: { name: "write_file", args: { content: "import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';" } } }
    }
  ];

  for (const t of hookTests) {
    const denyRes = await runNode(t.script, [], JSON.stringify(t.denyInput));
    assert(denyRes.code === 0, `${t.name} deny run exited ${denyRes.code}: ${denyRes.stderr}`);
    const denyJson = JSON.parse(denyRes.stdout);
    assert(denyJson.decision === "deny", `${t.name} expected deny decision, got ${denyRes.stdout}`);

    const allowRes = await runNode(t.script, [], JSON.stringify(t.allowInput));
    assert(allowRes.code === 0, `${t.name} allow run exited ${allowRes.code}: ${allowRes.stderr}`);
    const allowJson = JSON.parse(allowRes.stdout);
    assert(allowJson.decision === "allow", `${t.name} expected allow decision, got ${allowRes.stdout}`);
  }
}

async function checkAntigravityCompiledOutputs() {
  const agPluginsDir = path.join(rootDir, "dist", "antigravity", "plugins");
  const entries = (await readdir(agPluginsDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  assert(entries.length === 17, `Expected 17 Antigravity compiled plugins, got ${entries.length}`);

  let hooksChecked = 0;
  for (const pluginName of entries) {
    const pluginDir = path.join(agPluginsDir, pluginName);
    const manifest = JSON.parse(await readFile(path.join(pluginDir, "plugin.json"), "utf8"));
    const unknownKeys = Object.keys(manifest).filter((k) => !ALLOWED_ANTIGRAVITY_KEYS.has(k));
    assert(unknownKeys.length === 0, `Antigravity ${pluginName}/plugin.json has unknown keys: ${unknownKeys.join(", ")}`);

    const hooksPath = path.join(pluginDir, "hooks.json");
    if (await exists(hooksPath)) {
      hooksChecked += 1;
      const rawHooks = await readFile(hooksPath, "utf8");
      assert(!rawHooks.includes('"timeoutMs"'), `Antigravity ${pluginName}/hooks.json still contains "timeoutMs"`);
      const parsed = JSON.parse(rawHooks);
      assert(!Object.hasOwn(parsed, "hooks"), `Antigravity ${pluginName}/hooks.json must NOT have top-level "hooks" wrapper`);
      const topKeys = Object.keys(parsed);
      assert(topKeys.length === 1 && topKeys[0] === `${pluginName}-hooks`, `Antigravity ${pluginName}/hooks.json expected key '${pluginName}-hooks', got ${topKeys.join(", ")}`);
      const eventsMap = parsed[topKeys[0]];
      assert(eventsMap && typeof eventsMap === "object" && Array.isArray(eventsMap.PreToolUse), `Antigravity ${pluginName}/hooks.json must contain PreToolUse array`);

      for (const [eventName, list] of Object.entries(eventsMap)) {
        assert(Array.isArray(list), `${pluginName}/hooks.json event ${eventName} must be an array`);
        if (TOOL_HOOK_EVENTS.has(eventName)) {
          for (const group of list) {
            assert(typeof group.matcher === "string" && Array.isArray(group.hooks), `${pluginName}/hooks.json ${eventName} group missing matcher/hooks`);
            for (const h of group.hooks) {
              assert(h.type === "command" && typeof h.command === "string", `${pluginName}/hooks.json invalid command handler`);
              if (h.timeout !== undefined) {
                assert(Number.isInteger(h.timeout) && h.timeout > 0, `${pluginName}/hooks.json timeout must be positive integer seconds`);
              }
            }
          }
        }
      }
    }
  }
  assert(hooksChecked === 4, `Expected 4 Antigravity hooks.json files, found ${hooksChecked}`);
}

async function readValidJson(relPath) {
  const abs = path.join(rootDir, relPath);
  assert(await exists(abs), `Missing compiled manifest: ${relPath}`);
  return JSON.parse(await readFile(abs, "utf8"));
}

async function checkAllSixDistTargets() {
  const registry = await readValidJson("registry.json");
  const packs = await readValidJson("packs.json");
  assert(registry.pluginCount === 17, `registry.json expected 17 plugins, got ${registry.pluginCount}`);
  assert(packs.packCount === 19, `packs.json expected 19 packs, got ${packs.packCount}`);

  const ccMarket = await readValidJson("dist/claude-code/.claude-plugin/marketplace.json");
  const curMarket = await readValidJson("dist/cursor/.cursor-plugin/marketplace.json");
  const codexMarket = await readValidJson("dist/codex/.agents/plugins/marketplace.json");
  assert(ccMarket.plugins?.length === 17, "Claude Code marketplace must list 17 plugins");
  assert(curMarket.plugins?.length === 17, "Cursor marketplace must list 17 plugins");
  assert(codexMarket.plugins?.length === 17, "Codex marketplace must list 17 plugins");

  for (const p of registry.plugins) {
    assert(p.hookCount !== undefined && p.capabilities !== undefined, `registry.json entry ${p.name} missing hookCount/capabilities`);
    await readValidJson(`dist/antigravity/plugins/${p.name}/plugin.json`);
    await readValidJson(`dist/claude-code/plugins/${p.name}/.claude-plugin/plugin.json`);
    await readValidJson(`dist/cursor/plugins/${p.name}/.cursor-plugin/plugin.json`);
    await readValidJson(`dist/codex/plugins/${p.name}/plugin.json`);
    await readValidJson(`dist/gemini-cli/plugins/${p.name}/gemini-extension.json`);
  }

  const skillsShDir = path.join(rootDir, "dist", "skills-sh", "skills");
  const skillDirs = (await readdir(skillsShDir, { withFileTypes: true })).filter((d) => d.isDirectory());
  assert(skillDirs.length >= 49, `Expected >= 49 skills-sh directories, got ${skillDirs.length}`);
  for (const d of skillDirs) {
    assert(await exists(path.join(skillsShDir, d.name, "SKILL.md")), `skills-sh/${d.name} missing SKILL.md`);
  }
}

async function checkNegativeScriptInputs() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "atomic-dx-verify-"));
  try {
    const cases = [
      {
        name: "check-raid-register.mjs",
        script: "plugins/team/dxc-ba-delivery/skills/exec-steerco-raid/scripts/check-raid-register.mjs",
        file: "bad-raid.json",
        payload: { items: [{ id: "R-1", type: "Risk", severity: "High", owner: "", dueDate: "", mitigation: "" }] }
      },
      {
        name: "check-wcag-matrix.mjs",
        script: "plugins/team/dxc-ux-design-systems/skills/wcag-inclusive-design/scripts/check-wcag-matrix.mjs",
        file: "bad-wcag.json",
        payload: { criteria: [{ id: "1.4.3", name: "Text Contrast", type: "normal-text", contrastRatio: 2.5, passed: false }] }
      },
      {
        name: "check-cutover-gate.mjs",
        script: "plugins/team/dxc-ba-delivery/skills/uat-cutover-orchestrator/scripts/check-cutover-gate.mjs",
        file: "bad-cutover.json",
        payload: { openSev1Count: 1, uatApproved: false, dnsTtlSeconds: 3600, rollbackReady: false, checklist: [] }
      },
      {
        name: "validate-agentic-feed.mjs",
        script: "plugins/cross-cutting/dxc-agentic-commerce/skills/agentic-checkout-ucp-acp/scripts/validate-agentic-feed.mjs",
        file: "bad-commerce.json",
        payload: {
          schemaVersion: "1.0.0",
          commerceMode: "b2c",
          protocols: { ucp: { enabled: false }, acp: { enabled: false } },
          checkout: { paymentTokenization: "raw-card", idempotencyKeyRequired: false },
          agenticGuardrails: { requireHumanConfirmationForSubmit: false }
        }
      },
      {
        name: "check-redirect-parity.mjs",
        script: "plugins/cross-cutting/dxc-migration-data/skills/seo-redirect-parity/scripts/check-redirect-parity.mjs",
        file: "bad-redirects.json",
        payload: [
          { source: "/old-a", target: "/old-b", status: 301 },
          { source: "/old-b", target: "/old-a", status: 302 }
        ]
      }
    ];

    for (const c of cases) {
      const tmpFile = path.join(tmpDir, c.file);
      await writeFile(tmpFile, JSON.stringify(c.payload, null, 2), "utf8");
      const res = await runNode(c.script, ["--file", tmpFile]);
      assert(res.code !== 0, `${c.name} should exit non-zero on invalid input (got exit ${res.code}: ${res.stdout})`);
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

async function walkGeneratedFiles(dir, acc = []) {
  if (!(await exists(dir))) return acc;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkGeneratedFiles(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

async function checkAtomicCodegenCli() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "atomic-dx-codegen-"));
  try {
    const res = await runNode("packages/cli/dist/cli.js", [
      "generate",
      "--model",
      "plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json",
      "--out",
      tmpDir,
      "--target",
      "all",
      "--json"
    ]);
    assert(res.code === 0, `atomic-dx generate failed (exit ${res.code}): ${res.stderr}`);
    const parsed = JSON.parse(res.stdout);
    assert(parsed.ok === true, `atomic-dx generate returned ok !== true`);
    assert(
      Array.isArray(parsed.targetsGenerated) && parsed.targetsGenerated.length === 4,
      `Expected 4 generated targets, got ${JSON.stringify(parsed.targetsGenerated)}`
    );

    const byTarget = { sitecore: [], optimizely: [], umbraco: [], gherkin: [] };
    for (const target of Object.keys(byTarget)) {
      const targetDir = path.join(tmpDir, target);
      assert(await exists(targetDir), `Missing codegen target folder: ${target}`);
      const files = await walkGeneratedFiles(targetDir);
      assert(files.length > 0, `No files generated in ${target}/`);
      for (const file of files) {
        const content = await readFile(file, "utf8");
        assert(!content.includes("\r\n"), `Generated file uses CRLF instead of LF: ${file}`);
        assert(!content.includes("@sitecore-jss"), `Forbidden @sitecore-jss reference in ${file}`);
        assert(!content.includes("EPiServer.Find"), `Forbidden EPiServer.Find reference in ${file}`);
        assert(!content.includes("angular.module"), `Forbidden angular.module reference in ${file}`);
        byTarget[target].push(content);
      }
    }

    const sitecoreText = byTarget.sitecore.join("\n");
    const optimizelyText = byTarget.optimizely.join("\n");
    const umbracoText = byTarget.umbraco.join("\n");
    const gherkinText = byTarget.gherkin.join("\n");

    assert(sitecoreText.includes("@sitecore-content-sdk/nextjs"), "sitecore/ missing @sitecore-content-sdk/nextjs");
    assert(optimizelyText.includes("Optimizely"), "optimizely/ missing Optimizely");
    assert(umbracoText.includes("uSync"), "umbraco/ missing uSync");
    assert(umbracoText.includes("UmbLitElement"), "umbraco/ missing UmbLitElement");
    assert(gherkinText.includes("Feature:"), "gherkin/ missing Feature:");
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

async function checkInitClientCli() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "atomic-dx-client-"));
  try {
    const res = await runNode("packages/cli/dist/cli.js", [
      "init-client",
      "acme-industrial",
      "--pack",
      "sitecore-legacy",
      "--dir",
      tmpDir,
      "--json"
    ]);
    assert(res.code === 0, `atomic-dx init-client failed (exit ${res.code}): ${res.stderr}`);
    const cliOut = JSON.parse(res.stdout);
    assert(cliOut.ok === true && cliOut.clientSlug === "acme-industrial", "init-client JSON mismatch");

    const atomicDxPath = path.join(tmpDir, ".atomic-dx.json");
    const pluginsJsonPath = path.join(tmpDir, ".agents", "plugins.json");
    const agentsMdPath = path.join(tmpDir, "AGENTS.md");

    assert(await exists(atomicDxPath), "init-client missing .atomic-dx.json");
    assert(await exists(pluginsJsonPath), "init-client missing .agents/plugins.json");
    assert(await exists(agentsMdPath), "init-client missing AGENTS.md");

    const atomicDx = JSON.parse(await readFile(atomicDxPath, "utf8"));
    assert(atomicDx.clientSlug === "acme-industrial", `.atomic-dx.json expected clientSlug 'acme-industrial', got '${atomicDx.clientSlug}'`);
    assert(atomicDx.pack === "sitecore-legacy", `.atomic-dx.json expected pack 'sitecore-legacy', got '${atomicDx.pack}'`);
    assert(atomicDx.strictClientIsolation === true, ".atomic-dx.json expected strictClientIsolation: true");
    assert(Array.isArray(atomicDx.plugins) && atomicDx.plugins.includes("dxc-sitecore-legacy"), ".atomic-dx.json missing dxc-sitecore-legacy");

    const pluginsJson = JSON.parse(await readFile(pluginsJsonPath, "utf8"));
    assert(pluginsJson.clientSlug === "acme-industrial", ".agents/plugins.json expected clientSlug 'acme-industrial'");
    assert(Array.isArray(pluginsJson.plugins) && pluginsJson.plugins.includes("dxc-sitecore-legacy"), ".agents/plugins.json missing dxc-sitecore-legacy");

    const agentsMd = await readFile(agentsMdPath, "utf8");
    assert(agentsMd.includes("acme-industrial"), "AGENTS.md missing acme-industrial");
    assert(agentsMd.includes("dxc-sitecore-legacy"), "AGENTS.md missing dxc-sitecore-legacy");
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

const FRONTIER_AGENTS = [
  { agent: "principal-fde", plugin: "atomic-core", sourceDir: "plugins/core/atomic-core", file: "principal-fde.md" },
  { agent: "estate-scout", plugin: "dxc-migration-data", sourceDir: "plugins/cross-cutting/dxc-migration-data", file: "estate-scout.md" },
  { agent: "secops-auditor", plugin: "atomic-secops", sourceDir: "plugins/core/atomic-secops", file: "secops-auditor.md" },
  { agent: "independent-reviewer", plugin: "dxc-qa-launch-growth", sourceDir: "plugins/cross-cutting/dxc-qa-launch-growth", file: "independent-reviewer.md" }
];
const FRONTIER_AGENT_SET = new Set(FRONTIER_AGENTS.map((a) => a.agent));
const ISOLATION_BOUNDARY_SET = new Set([
  "main-loop",
  "context-quarantine",
  "adversarial-security",
  "independent-review"
]);

async function checkSpecialistSubagents() {
  const registry = await readValidJson("registry.json");
  const byName = new Map((registry.plugins ?? []).map((p) => [p.name, p]));

  for (const agent of FRONTIER_AGENTS) {
    const srcFile = path.join(rootDir, agent.sourceDir, "agents", agent.file);
    const agFile = path.join(rootDir, "dist", "antigravity", "plugins", agent.plugin, "agents", agent.file);
    const ccFile = path.join(rootDir, "dist", "claude-code", "plugins", agent.plugin, "agents", agent.file);

    assert(await exists(srcFile), `Missing source frontier agent: ${agent.sourceDir}/agents/${agent.file}`);
    assert(await exists(agFile), `Missing Antigravity compiled frontier agent: dist/antigravity/plugins/${agent.plugin}/agents/${agent.file}`);
    assert(await exists(ccFile), `Missing Claude Code compiled frontier agent: dist/claude-code/plugins/${agent.plugin}/agents/${agent.file}`);

    const regEntry = byName.get(agent.plugin);
    assert(
      regEntry && Array.isArray(regEntry.agents) && regEntry.agents.includes(agent.agent),
      `registry.json entry for '${agent.plugin}' missing agent '${agent.agent}'`
    );
  }
}

async function checkExplainHooksAndNoOpalAi() {
  const hookExplainTests = [
    {
      name: "atomic-secops",
      script: "plugins/core/atomic-secops/hooks/client-isolation-guard.mjs",
      denyInput: { toolCall: { name: "read_file", args: { path: ".env.production" } } }
    },
    {
      name: "dxc-sitecore",
      script: "plugins/platforms/sitecore/dxc-sitecore/hooks/guard-modern-sitecore.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "import { Layout } from '@sitecore-jss/sitecore-jss-nextjs';" } } }
    },
    {
      name: "dxc-optimizely",
      script: "plugins/platforms/optimizely/dxc-optimizely/hooks/guard-modern-optimizely.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "using EPiServer.Find;" } } }
    },
    {
      name: "dxc-umbraco",
      script: "plugins/platforms/umbraco/dxc-umbraco/hooks/guard-modern-umbraco.mjs",
      denyInput: { toolCall: { name: "write_file", args: { content: "angular.module('umbraco').controller('LegacyCtrl', () => {});" } } }
    }
  ];

  for (const t of hookExplainTests) {
    const res = await runNode(t.script, ["--explain"], JSON.stringify(t.denyInput));
    assert(res.code === 0, `${t.name} --explain exited ${res.code}: ${res.stderr}`);
    const parsed = JSON.parse(res.stdout);
    assert(parsed.decision === "deny", `${t.name} --explain expected decision 'deny', got ${res.stdout}`);
    assert(typeof parsed.code === "string" && parsed.code.length > 0, `${t.name} --explain missing non-empty 'code'`);
    assert(
      parsed.remediation && typeof parsed.remediation === "object" && typeof parsed.remediation.action === "string" && parsed.remediation.action.length > 0,
      `${t.name} --explain missing structured 'remediation' object`
    );
  }

  const pluginFiles = await walkFiles(path.join(rootDir, "plugins"));
  for (const file of pluginFiles) {
    const raw = await readFile(file, "utf8");
    const rel = path.relative(rootDir, file).replace(/\\/g, "/");
    const lines = raw.split(/\r?\n/);
    for (let idx = 0; idx < lines.length; idx += 1) {
      const line = lines[idx];
      if (/\bOpal\s+AI\b/i.test(line) && !/\bMark\s+AI\b/i.test(line)) {
        assert(false, `Stale standalone 'Opal AI' mention without 'Mark AI' in ${rel}:${idx + 1}`);
      }
    }
  }
}

async function checkExactFourFrontierAgents() {
  const allPluginFiles = await walkFiles(path.join(rootDir, "plugins"));
  const sourceAgentFiles = allPluginFiles
    .map((f) => path.relative(rootDir, f).replace(/\\/g, "/"))
    .filter((rel) => /\/agents\/[^/]+\.md$/i.test(rel))
    .sort();

  const expectedSourceFiles = FRONTIER_AGENTS.map((a) => `${a.sourceDir}/agents/${a.file}`).sort();
  assert(
    sourceAgentFiles.length === 4 &&
      sourceAgentFiles.every((f, idx) => f === expectedSourceFiles[idx]),
    `Expected exact 4 agent .md files under plugins/**/agents/, got ${JSON.stringify(sourceAgentFiles)}`
  );

  const registry = await readValidJson("registry.json");
  assert(
    Array.isArray(registry.plugins) && registry.plugins.length === 17,
    `Expected 17 plugins in registry.json for frontier agent check, got ${registry.plugins?.length ?? 0}`
  );

  const expectedPluginByAgent = new Map(FRONTIER_AGENTS.map((a) => [a.agent, a]));
  const registeredAgents = [];
  for (const p of registry.plugins) {
    const agents = Array.isArray(p.agents) ? p.agents : [];
    for (const agentName of agents) {
      registeredAgents.push(agentName);
      const expected = expectedPluginByAgent.get(agentName);
      assert(expected && expected.plugin === p.name, `Unexpected agent '${agentName}' registered in plugin '${p.name}'`);
      const agFile = path.join(rootDir, "dist", "antigravity", "plugins", p.name, "agents", `${agentName}.md`);
      const ccFile = path.join(rootDir, "dist", "claude-code", "plugins", p.name, "agents", `${agentName}.md`);
      assert(await exists(agFile), `Missing Antigravity compiled agent: dist/antigravity/plugins/${p.name}/agents/${agentName}.md`);
      assert(await exists(ccFile), `Missing Claude Code compiled agent: dist/claude-code/plugins/${p.name}/agents/${agentName}.md`);
    }
  }
  assert(
    registeredAgents.length === 4 && registeredAgents.every((a) => FRONTIER_AGENT_SET.has(a)),
    `Expected exact 4 frontier agents in registry.json, got ${JSON.stringify(registeredAgents)}`
  );
}

function runMcpStdioSession(requests) {
  return new Promise((resolve, reject) => {
    const serverPath = path.resolve(rootDir, "packages/mcp-server/dist/index.js");
    const child = spawn(process.execPath, [serverPath], {
      cwd: rootDir,
      stdio: ["pipe", "pipe", "pipe"]
    });

    const expectedIds = new Set(requests.filter((r) => r.id !== undefined).map((r) => r.id));
    const responses = new Map();
    let stdoutBuf = "";
    let stderrBuf = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`MCP stdio session timed out. Received ids=[${[...responses.keys()].join(",")}], stderr=${stderrBuf}`));
    }, 10000);

    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderrBuf += chunk;
    });

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdoutBuf += chunk;
      let newlineIdx = stdoutBuf.indexOf("\n");
      while (newlineIdx !== -1) {
        const line = stdoutBuf.slice(0, newlineIdx).trim();
        stdoutBuf = stdoutBuf.slice(newlineIdx + 1);
        if (line.length > 0) {
          let parsed;
          try {
            parsed = JSON.parse(line);
          } catch (err) {
            clearTimeout(timer);
            settled = true;
            child.kill();
            reject(new Error(`Invalid JSON-RPC line from MCP server: ${line} (${err.message})`));
            return;
          }
          if (parsed.id !== undefined) {
            responses.set(parsed.id, parsed);
            if (responses.size >= expectedIds.size) {
              child.stdin.end();
            }
          }
        }
        newlineIdx = stdoutBuf.indexOf("\n");
      }
    });

    child.on("error", (err) => {
      if (settled) return;
      clearTimeout(timer);
      settled = true;
      reject(err);
    });

    child.on("close", (code) => {
      if (settled) return;
      clearTimeout(timer);
      settled = true;
      resolve({ code: code ?? 1, responses, stderr: stderrBuf.trim() });
    });

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
  });
}

async function checkMcpServerStdio() {
  const mcpEntry = path.join(rootDir, "packages", "mcp-server", "dist", "index.js");
  assert(await exists(mcpEntry), "Missing built MCP server at packages/mcp-server/dist/index.js");

  const session = await runMcpStdioSession([
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "atomic-dx-verify", version: "1.0.0" }
      }
    },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "atomic_list_team", arguments: {} }
    },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "atomic_plan_delegation",
        arguments: { objective: "rfp-to-proposal", clientSlug: "meridian", platform: "sitecore" }
      }
    },
    { jsonrpc: "2.0", id: 5, method: "resources/list", params: {} }
  ]);

  assert(session.code === 0, `MCP server exited with code ${session.code}: ${session.stderr}`);

  const initRes = session.responses.get(1);
  assert(initRes && !initRes.error && initRes.result?.serverInfo?.name === "atomic-dx-mcp", "MCP initialize response invalid");

  const toolsRes = session.responses.get(2);
  const toolNames = new Set((toolsRes?.result?.tools ?? []).map((t) => t.name));
  const expectedTools = [
    "atomic_plan_delegation",
    "atomic_detect_estate",
    "atomic_generate_dxp",
    "atomic_init_client",
    "atomic_audit_repo",
    "atomic_list_team"
  ];
  for (const name of expectedTools) {
    assert(toolNames.has(name), `MCP tools/list missing tool '${name}'`);
  }
  assert(toolNames.size === 6, `MCP tools/list expected 6 tools, got ${toolNames.size}`);

  const teamCallRes = session.responses.get(3);
  assert(teamCallRes && !teamCallRes.error && Array.isArray(teamCallRes.result?.content), "MCP atomic_list_team failed");
  const teamPayload = JSON.parse(teamCallRes.result.content[0].text);
  assert(
    teamPayload.teamCount === 4 && Array.isArray(teamPayload.specialists) && teamPayload.specialists.length === 4,
    `MCP atomic_list_team expected teamCount === 4, got ${teamPayload.teamCount ?? teamPayload.specialists?.length}`
  );
  assert(
    teamPayload.specialists[0]?.agent === "principal-fde",
    `MCP atomic_list_team expected principal-fde sorted first, got ${teamPayload.specialists[0]?.agent}`
  );
  for (const s of teamPayload.specialists) {
    assert(FRONTIER_AGENT_SET.has(s.agent), `MCP atomic_list_team returned unexpected agent '${s.agent}'`);
    assert(ISOLATION_BOUNDARY_SET.has(s.isolationBoundary), `MCP atomic_list_team invalid isolationBoundary '${s.isolationBoundary}'`);
  }

  const planCallRes = session.responses.get(4);
  assert(planCallRes && !planCallRes.error && Array.isArray(planCallRes.result?.content), "MCP atomic_plan_delegation failed");
  const planPayload = JSON.parse(planCallRes.result.content[0].text);
  assert(
    planPayload.playbookId === "rfp-to-proposal" && planPayload.platform === "sitecore" && Array.isArray(planPayload.phases) && planPayload.phases.length > 0,
    `MCP atomic_plan_delegation returned unexpected payload: ${planCallRes.result.content[0].text}`
  );
  for (const phase of planPayload.phases) {
    assert(FRONTIER_AGENT_SET.has(phase.ownerAgent), `MCP atomic_plan_delegation invalid ownerAgent '${phase.ownerAgent}'`);
    assert(ISOLATION_BOUNDARY_SET.has(phase.isolationBoundary), `MCP atomic_plan_delegation invalid isolationBoundary '${phase.isolationBoundary}'`);
    assert(Array.isArray(phase.skills) && phase.skills.length >= 1, `MCP atomic_plan_delegation phase '${phase.id}' missing skills`);
  }

  const resourcesRes = session.responses.get(5);
  const resourceUris = new Set((resourcesRes?.result?.resources ?? []).map((r) => r.uri));
  for (const uri of ["atomic://registry", "atomic://packs", "atomic://scorecard", "atomic://playbooks"]) {
    assert(resourceUris.has(uri), `MCP resources/list missing resource '${uri}'`);
  }
  assert(resourceUris.size === 4, `MCP resources/list expected 4 resources, got ${resourceUris.size}`);
}

async function checkPlaybooksAndDelegationCli() {
  const expectedPlaybooks = [
    "rfp-to-proposal.json",
    "legacy-eol-modernization.json",
    "multi-brand-b2b-commerce.json",
    "azure-data-ai-search.json",
    "managed-ops-qbr.json"
  ];

  const packsJson = await readValidJson("packs.json");
  const knownPacks = new Set((packsJson.packs ?? []).map((p) => p.id));

  const playbooksDir = path.join(rootDir, "playbooks");
  assert(await exists(playbooksDir), "Missing playbooks/ directory");

  for (const fileName of expectedPlaybooks) {
    const pb = await readValidJson(`playbooks/${fileName}`);
    assert(typeof pb.id === "string" && /^[a-z0-9-]+$/.test(pb.id), `${fileName}: invalid id`);
    assert(typeof pb.title === "string" && pb.title.length >= 4, `${fileName}: invalid title`);
    assert(typeof pb.summary === "string" && pb.summary.length >= 10, `${fileName}: invalid summary`);
    assert(Array.isArray(pb.clientOutcomes) && pb.clientOutcomes.length >= 1, `${fileName}: empty clientOutcomes`);
    assert(Array.isArray(pb.triggerKeywords) && pb.triggerKeywords.length >= 1, `${fileName}: empty triggerKeywords`);
    assert(Array.isArray(pb.recommendedPacks) && pb.recommendedPacks.length >= 1, `${fileName}: empty recommendedPacks`);
    for (const packId of pb.recommendedPacks) {
      assert(knownPacks.has(packId), `${fileName}: unknown recommendedPack '${packId}'`);
    }
    assert(Number.isInteger(pb.estimatedHumanCheckpoints) && pb.estimatedHumanCheckpoints >= 0, `${fileName}: invalid estimatedHumanCheckpoints`);
    assert(Array.isArray(pb.phases) && pb.phases.length >= 1, `${fileName}: empty phases`);
    for (const phase of pb.phases) {
      assert(Number.isInteger(phase.step) && phase.step >= 1, `${fileName}: invalid phase step`);
      assert(typeof phase.id === "string" && /^[a-z0-9-]+$/.test(phase.id), `${fileName}: invalid phase id`);
      assert(typeof phase.ownerAgent === "string" && FRONTIER_AGENT_SET.has(phase.ownerAgent), `${fileName}: invalid ownerAgent '${phase.ownerAgent}'`);
      assert(typeof phase.isolationBoundary === "string" && ISOLATION_BOUNDARY_SET.has(phase.isolationBoundary), `${fileName}: invalid isolationBoundary '${phase.isolationBoundary}'`);
      assert(Array.isArray(phase.skills) && phase.skills.length >= 1, `${fileName}: phase ${phase.id} skills missing`);
      assert(Array.isArray(phase.parallelWith), `${fileName}: phase ${phase.id} parallelWith must be array`);
      assert(Array.isArray(phase.inputs) && phase.inputs.length >= 1, `${fileName}: phase ${phase.id} inputs missing`);
      assert(Array.isArray(phase.outputs) && phase.outputs.length >= 1, `${fileName}: phase ${phase.id} outputs missing`);
      assert(typeof phase.humanApprovalGate === "boolean", `${fileName}: phase ${phase.id} humanApprovalGate must be boolean`);
    }
  }

  const delegateRes = await runNode("packages/cli/dist/cli.js", [
    "delegate",
    "rfp-to-proposal",
    "--client",
    "meridian",
    "--platform",
    "sitecore",
    "--json"
  ]);
  assert(delegateRes.code === 0, `atomic-dx delegate failed (exit ${delegateRes.code}): ${delegateRes.stderr}`);
  const delegateOut = JSON.parse(delegateRes.stdout);
  assert(delegateOut.ok === true, "atomic-dx delegate expected ok: true");
  assert(delegateOut.playbookId === "rfp-to-proposal", `Expected playbookId 'rfp-to-proposal', got '${delegateOut.playbookId}'`);
  assert(delegateOut.clientSlug === "meridian", `Expected clientSlug 'meridian', got '${delegateOut.clientSlug}'`);
  assert(delegateOut.platform === "sitecore", `Expected platform 'sitecore', got '${delegateOut.platform}'`);
  assert(Array.isArray(delegateOut.recommendedPacks) && delegateOut.recommendedPacks.includes("sitecore"), "delegate missing 'sitecore' pack");
  assert(Array.isArray(delegateOut.phases) && delegateOut.phases.length > 0, "delegate missing phases");
  for (const phase of delegateOut.phases) {
    assert(FRONTIER_AGENT_SET.has(phase.ownerAgent), `delegate invalid ownerAgent '${phase.ownerAgent}'`);
    assert(ISOLATION_BOUNDARY_SET.has(phase.isolationBoundary), `delegate invalid isolationBoundary '${phase.isolationBoundary}'`);
    assert(Array.isArray(phase.skills) && phase.skills.length >= 1, `delegate phase '${phase.id}' missing skills`);
  }

  const teamRes = await runNode("packages/cli/dist/cli.js", ["team", "--json"]);
  assert(teamRes.code === 0, `atomic-dx team failed (exit ${teamRes.code}): ${teamRes.stderr}`);
  const teamOut = JSON.parse(teamRes.stdout);
  assert(teamOut.ok === true, "atomic-dx team expected ok: true");
  assert(teamOut.teamCount === 4, `Expected teamCount 4, got ${teamOut.teamCount}`);
  assert(teamOut.totalPlugins === 17 && teamOut.totalSkills === 49, `Expected 17 plugins & 49 skills, got ${teamOut.totalPlugins}/${teamOut.totalSkills}`);
  assert(Array.isArray(teamOut.specialists) && teamOut.specialists.length === 4, `Expected 4 frontier specialists, got ${teamOut.specialists?.length}`);
  assert(teamOut.specialists[0]?.agent === "principal-fde", `Expected principal-fde first, got ${teamOut.specialists[0]?.agent}`);
  for (const s of teamOut.specialists) {
    assert(
      FRONTIER_AGENT_SET.has(s.agent) &&
        ISOLATION_BOUNDARY_SET.has(s.isolationBoundary) &&
        s.plugin &&
        Array.isArray(s.roles) &&
        Array.isArray(s.packs) &&
        s.capabilities,
      `Invalid frontier agent entry: ${JSON.stringify(s)}`
    );
  }
}

const DOC_REQUIRED_FILES = [
  "README.md",
  "CONTRIBUTING.md",
  "AGENTS.md",
  "docs/quickstart.md",
  "docs/executive-overview.md",
  "docs/architecture.md",
  "docs/catalog.md",
  "docs/security-and-evals.md",
  "docs/gtm-positioning.md",
  "traces/fortune500-replatform-trace.md"
];

const STALE_PERSONA_AGENT_NAMES = [
  "agency-engagement-director",
  "secops-reviewer",
  "launch-readiness-auditor",
  "sitecore-arch-reviewer",
  "optimizely-arch-reviewer",
  "umbraco-arch-reviewer",
  "strategy-presales-partner",
  "ux-design-director",
  "delivery-ba-lead",
  "migration-factory-lead",
  "commerce-erp-architect",
  "composable-fe-lead",
  "cloud-data-ai-architect",
  "managed-ops-sre-lead"
];

function stripMarkdownCode(markdown) {
  const lines = markdown.split("\n");
  const kept = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (const line of lines) {
    const trimmed = line.trimStart();
    if (!inFence) {
      const openMatch = trimmed.match(/^(`{3,}|~{3,})/);
      if (openMatch) {
        inFence = true;
        fenceChar = openMatch[1][0];
        fenceLen = openMatch[1].length;
        continue;
      }
      kept.push(line.replace(/`[^`\n]+`/g, ""));
    } else {
      const closeRe = new RegExp(`^\\${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(trimmed)) {
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
      }
    }
  }
  return kept.join("\n");
}

async function checkDocsCohesionAndLinks() {
  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;

  for (const relPath of DOC_REQUIRED_FILES) {
    const absPath = path.join(rootDir, relPath);
    assert(await exists(absPath), `Missing required documentation file: ${relPath}`);

    const raw = await readFile(absPath, "utf8");
    assert(!raw.includes("\r\n"), `Documentation file uses CRLF instead of LF: ${relPath}`);

    for (const staleName of STALE_PERSONA_AGENT_NAMES) {
      const staleRe = new RegExp(`(?<![a-z0-9-])${staleName}(?![a-z0-9-])`);
      assert(!staleRe.test(raw), `Stale persona agent name '${staleName}' found in ${relPath}`);
    }

    if (relPath === "README.md") {
      assert(raw.includes("<!-- SCORECARD:START -->"), "README.md missing <!-- SCORECARD:START -->");
      assert(raw.includes("<!-- SCORECARD:END -->"), "README.md missing <!-- SCORECARD:END -->");
    }

    const stripped = stripMarkdownCode(raw);
    const docDir = path.dirname(absPath);
    for (const match of stripped.matchAll(linkRe)) {
      let target = match[1].trim();
      if (!target) continue;
      if (target.startsWith("<") && target.endsWith(">")) {
        target = target.slice(1, -1).trim();
      } else {
        target = target.split(/\s+/)[0];
      }
      if (
        !target ||
        target.startsWith("#") ||
        /^https?:\/\//i.test(target) ||
        /^mailto:/i.test(target)
      ) {
        continue;
      }

      const cleanTarget = target.split("#")[0].split("?")[0].trim();
      if (!cleanTarget) continue;

      const resolved = path.resolve(docDir, cleanTarget);
      assert(
        await exists(resolved),
        `Broken relative Markdown link in ${relPath}: '${match[1]}' -> '${path.relative(rootDir, resolved).replace(/\\/g, "/")}' does not exist`
      );
    }
  }
}

async function main() {
  const checks = [
    ["1. Zero stale sitecore-xp / dxc-sitecore-xp references", checkNoStaleSitecoreXp],
    ["2. Fixture platform/generation/pack detection (6/6)", checkFixtureDetection],
    ["3. PreToolUse hooks deny + allow tests (4/4)", checkPreToolUseHooks],
    ["4. Antigravity plugin.json & hooks.json spec compliance", checkAntigravityCompiledOutputs],
    ["5. All 6 dist targets & root manifests valid JSON", checkAllSixDistTargets],
    ["6. Negative-input exit non-zero tests on CLI scripts (5/5)", checkNegativeScriptInputs],
    ["7. Cross-DXP atomic-dx generate CLI + output validation", checkAtomicCodegenCli],
    ["8. Client-isolated atomic-dx init-client workspace scaffolding", checkInitClientCli],
    ["9. Exact 4 frontier agents (1+3) in source, dist, and registry.json", checkSpecialistSubagents],
    ["10. PreToolUse hooks --explain JSON & zero stale Opal AI mentions", checkExplainHooksAndNoOpalAi],
    ["11. Zero extra persona .md files under plugins/**/agents/ and registry.json", checkExactFourFrontierAgents],
    ["12. MCP server stdio JSON-RPC 2.0 (6 tools, 4 resources, 4-agent team)", checkMcpServerStdio],
    ["13. Playbooks (5/5) 1+3 schema + atomic-dx delegate & team CLI", checkPlaybooksAndDelegationCli],
    ["14. Documentation cohesion, link integrity & zero stale references", checkDocsCohesionAndLinks]
  ];

  for (const [label, fn] of checks) {
    await fn();
    console.log(`[PASS] ${label}`);
  }
  console.log(`Repository verification complete: all ${checks.length} checks passed.`);
}

main().catch((err) => {
  console.error(`[FAIL] ${err.message}`);
  process.exitCode = 1;
});
