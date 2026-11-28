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
  assert(entries.length === 15, `Expected 15 Antigravity compiled plugins, got ${entries.length}`);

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
  assert(registry.pluginCount === 15, `registry.json expected 15 plugins, got ${registry.pluginCount}`);
  assert(packs.packCount === 16, `packs.json expected 16 packs, got ${packs.packCount}`);

  const ccMarket = await readValidJson("dist/claude-code/.claude-plugin/marketplace.json");
  const curMarket = await readValidJson("dist/cursor/.cursor-plugin/marketplace.json");
  const codexMarket = await readValidJson("dist/codex/.agents/plugins/marketplace.json");
  assert(ccMarket.plugins?.length === 15, "Claude Code marketplace must list 15 plugins");
  assert(curMarket.plugins?.length === 15, "Cursor marketplace must list 15 plugins");
  assert(codexMarket.plugins?.length === 15, "Codex marketplace must list 15 plugins");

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
  assert(skillDirs.length >= 43, `Expected >= 43 skills-sh directories, got ${skillDirs.length}`);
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

async function checkSpecialistSubagents() {
  const expectedAgents = [
    { plugin: "atomic-secops", sourceDir: "plugins/core/atomic-secops", file: "secops-reviewer.md" },
    { plugin: "dxc-sitecore", sourceDir: "plugins/platforms/sitecore/dxc-sitecore", file: "sitecore-arch-reviewer.md" },
    { plugin: "dxc-optimizely", sourceDir: "plugins/platforms/optimizely/dxc-optimizely", file: "optimizely-arch-reviewer.md" },
    { plugin: "dxc-umbraco", sourceDir: "plugins/platforms/umbraco/dxc-umbraco", file: "umbraco-arch-reviewer.md" },
    { plugin: "dxc-qa-launch-growth", sourceDir: "plugins/cross-cutting/dxc-qa-launch-growth", file: "launch-readiness-auditor.md" }
  ];

  const registry = await readValidJson("registry.json");
  const byName = new Map((registry.plugins ?? []).map((p) => [p.name, p]));

  for (const agent of expectedAgents) {
    const srcFile = path.join(rootDir, agent.sourceDir, "agents", agent.file);
    const agFile = path.join(rootDir, "dist", "antigravity", "plugins", agent.plugin, "agents", agent.file);
    const ccFile = path.join(rootDir, "dist", "claude-code", "plugins", agent.plugin, "agents", agent.file);

    assert(await exists(srcFile), `Missing source subagent: ${agent.sourceDir}/agents/${agent.file}`);
    assert(await exists(agFile), `Missing Antigravity compiled subagent: dist/antigravity/plugins/${agent.plugin}/agents/${agent.file}`);
    assert(await exists(ccFile), `Missing Claude Code compiled subagent: dist/claude-code/plugins/${agent.plugin}/agents/${agent.file}`);

    const regEntry = byName.get(agent.plugin);
    const agentName = agent.file.replace(/\.md$/i, "");
    assert(
      regEntry && Array.isArray(regEntry.agents) && regEntry.agents.includes(agentName),
      `registry.json entry for '${agent.plugin}' missing agent '${agentName}'`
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
    ["9. Specialist subagents (5/5) in source, dist, and registry.json", checkSpecialistSubagents],
    ["10. PreToolUse hooks --explain JSON & zero stale Opal AI mentions", checkExplainHooksAndNoOpalAi]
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
