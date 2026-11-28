#!/usr/bin/env node
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateFromAtomicModel, type GenerateTargetOption } from "@atomic-dx/atomic-codegen";
import {
  compileAll,
  discoverPlugins,
  listTeam,
  PACK_TEMPLATES,
  planDelegation,
  resolvePacks,
  type Generation,
  type PackDefinition,
  type Platform
} from "@atomic-dx/compiler";
import { runAudit } from "@atomic-dx/security-scanner";
import { runEvals } from "@atomic-dx/eval-harness";
import { detectProject } from "./detect.js";

const INSTALL_TARGETS = [
  "antigravity",
  "claude-code",
  "cursor",
  "codex",
  "gemini-cli",
  "skills-sh"
] as const;

const CODEGEN_TARGETS = ["all", "sitecore", "optimizely", "umbraco", "gherkin"] as const;
const CLIENT_RUNTIMES = ["all", "antigravity", "claude-code", "cursor", "codex", "gemini-cli"] as const;
const DELEGATE_PLATFORMS = ["sitecore", "optimizely", "umbraco", "universal"] as const;
const DELEGATE_GENERATIONS = ["modern", "legacy", "universal"] as const;
const CLIENT_SLUG_RE = /^[a-z0-9-]+$/;

type InstallTarget = (typeof INSTALL_TARGETS)[number];
type ClientRuntime = (typeof CLIENT_RUNTIMES)[number];

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  const val = args[idx + 1];
  return val.startsWith("-") ? undefined : val;
}

function getPositionalArgs(args: string[], valueFlags: Set<string>): string[] {
  const positional: string[] = [];
  for (let i = 1; i < args.length; i += 1) {
    const token = args[i];
    if (token.startsWith("-")) {
      if (valueFlags.has(token) && i + 1 < args.length && !args[i + 1].startsWith("-")) {
        i += 1;
      }
      continue;
    }
    positional.push(token);
  }
  return positional;
}

async function writeTextLf(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const normalized = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  await writeFile(filePath, normalized.endsWith("\n") ? normalized : `${normalized}\n`, "utf8");
}

async function findWorkspaceRoot(startDir: string): Promise<string> {
  let current = path.resolve(startDir);
  while (true) {
    try {
      await access(path.join(current, "pnpm-workspace.yaml"));
      return current;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) {
        return path.resolve(startDir);
      }
      current = parent;
    }
  }
}

function printUsage(): void {
  console.log(`atomic-dx CLI

Usage:
  atomic-dx compile                  Compile all plugins into 6 IDE/CLI targets + registry.json + packs.json
  atomic-dx detect <dir> [--json]    Detect DXP platform, generation, EOL flags, and recommended pack
  atomic-dx generate --model <path> [--out <dir>] [--target all|sitecore|optimizely|umbraco|gherkin] [--json]
                                     Generate Sitecore, Optimizely, Umbraco, and Gherkin artifacts from canonical model
  atomic-dx init-client <client-slug> --pack <pack-id> [--dir <target-dir>] [--runtime all|antigravity|claude-code|cursor|codex|gemini-cli] [--json]
                                     Scaffold client-isolated workspace (.atomic-dx.json, .agents/plugins.json, AGENTS.md)
  atomic-dx delegate <playbook-or-objective> [--client <slug>] [--platform sitecore|optimizely|umbraco] [--generation modern|legacy] [--json]
                                     Plan Skills-First 1+3 delegation across playbooks, progressive skills, packs, and approval gates
  atomic-dx team [--role <role>] [--platform <platform>] [--json]
                                     List the 1+3 Skills-First Frontier Agents (1 Principal FDE + 3 Isolation Boundaries)
  atomic-dx packs [--json]           List all 19 Role+Generation packs
  atomic-dx install-cmd --pack <pack-id> [--target all|antigravity|claude-code|cursor|codex|gemini-cli|skills-sh] [--json]
                                     Print ready-to-copy install commands for a Role+Generation pack
  atomic-dx doctor [--json]          Run compile, security audit, and eval harness executive summary
  atomic-dx audit                    Run SkillsBench, AAIF, portability, and toxic-flow security audit
  atomic-dx eval [--live] [--plugin <name>]
                                     Run cross-catalog trigger F1, deterministic tasks, and drift evals`);
}

async function loadPacksWithMembers(rootDir: string): Promise<PackDefinition[]> {
  try {
    const raw = await readFile(path.join(rootDir, "packs.json"), "utf8");
    const parsed = JSON.parse(raw) as { packs?: PackDefinition[] };
    if (Array.isArray(parsed.packs) && parsed.packs.length > 0) {
      return parsed.packs;
    }
  } catch {
    // Fallback to live discovery if packs.json has not been generated yet
  }
  const plugins = await discoverPlugins(rootDir);
  return resolvePacks(plugins).packs;
}

async function loadPluginSkillsMap(rootDir: string): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  try {
    const raw = await readFile(path.join(rootDir, "registry.json"), "utf8");
    const parsed = JSON.parse(raw) as { plugins?: Array<{ name: string; skills: string[] }> };
    if (Array.isArray(parsed.plugins)) {
      for (const p of parsed.plugins) {
        map.set(p.name, p.skills ?? []);
      }
      return map;
    }
  } catch {
    // Fallback to live discovery
  }
  const plugins = await discoverPlugins(rootDir);
  for (const p of plugins) {
    map.set(p.manifest.name, p.manifest.skills.map((s) => s.name));
  }
  return map;
}

function buildTargetCommands(
  pack: PackDefinition,
  target: InstallTarget,
  skillsByPlugin: Map<string, string[]>
): string[] {
  const plugins = pack.plugins;
  switch (target) {
    case "antigravity":
      return plugins.map((p) => `cp -r ./dist/antigravity/plugins/${p} ~/.gemini/antigravity/plugins/${p}`);
    case "claude-code":
      return [
        "claude plugin marketplace add ./dist/claude-code",
        ...plugins.map((p) => `claude plugin install ${p}@atomic-dx`)
      ];
    case "cursor":
      return [
        "# Register ./dist/cursor/.cursor-plugin/marketplace.json or install per plugin:",
        ...plugins.map((p) => `cp -r ./dist/cursor/plugins/${p} .cursor/plugins/${p}`)
      ];
    case "codex":
      return [
        "# Register ./dist/codex/.agents/plugins/marketplace.json or install per plugin:",
        ...plugins.map((p) => `cp -r ./dist/codex/plugins/${p} .agents/plugins/${p}`)
      ];
    case "gemini-cli":
      return plugins.map((p) => `gemini extensions install ./dist/gemini-cli/plugins/${p}`);
    case "skills-sh": {
      const skills = plugins.flatMap((p) => skillsByPlugin.get(p) ?? []);
      if (skills.length === 0) {
        return ["npx skills add ./dist/skills-sh --all"];
      }
      return skills.map((s) => `npx skills add ./dist/skills-sh --skill ${s}`);
    }
  }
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
  runtime: ClientRuntime,
  commands: Record<string, string[]>
): string {
  const lines: string[] = [
    `# AGENTS.md — ${clientSlug} (${pack.displayName})`,
    "",
    `Client workspace initialized by \`atomic-dx init-client\` with strict client isolation enabled.`,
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
    `## Configured Runtime Installation (${runtime})`,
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

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h") {
    printUsage();
    return;
  }

  const rootDir = await findWorkspaceRoot(process.cwd());

  if (command === "compile") {
    const result = await compileAll(rootDir);
    for (const w of result.warnings) {
      console.warn(`[warn] ${w.plugin}${w.field ? `.${w.field}` : ""}: ${w.message}`);
    }
    for (const e of result.errors) {
      console.error(`[error] ${e.plugin}${e.field ? `.${e.field}` : ""}: ${e.message}`);
    }
    if (!result.ok) {
      process.exitCode = 1;
      return;
    }
    console.log(
      `Compiled ${result.pluginsCompiled} plugin(s) into ${result.targets.length} targets (${result.targets.join(", ")}).`
    );
    console.log(`Generated ${result.registryPath} and ${result.packsPath} (${result.packs.length} packs).`);
    return;
  }

  if (command === "detect") {
    const targetArg = args.find((a, idx) => idx > 0 && !a.startsWith("-")) ?? ".";
    const asJson = args.includes("--json");
    const result = await detectProject(path.resolve(process.cwd(), targetArg));
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }
    console.log(`Target:           ${result.targetDir}`);
    console.log(`Platform:         ${result.platform}`);
    console.log(`Generation:       ${result.generation}`);
    console.log(`Recommended Pack: ${result.recommendedPack}`);
    if (result.secondaryPacks.length > 0) {
      console.log(`Secondary Packs:  ${result.secondaryPacks.join(", ")}`);
    }
    if (result.targetFrameworks.length > 0) {
      console.log(`TFMs:             ${result.targetFrameworks.join(", ")}`);
    }
    if (result.eolFlags.length > 0) {
      console.log("EOL / Legacy Flags:");
      for (const flag of result.eolFlags) {
        console.log(`  - ${flag}`);
      }
    }
    if (result.evidence.length > 0) {
      console.log("Evidence:");
      for (const ev of result.evidence) {
        console.log(`  - ${ev}`);
      }
    }
    console.log(`Next Step:        atomic-dx install-cmd --pack ${result.recommendedPack}`);
    return;
  }

  if (command === "generate") {
    const modelArg = getArgValue(args, "--model");
    const outArg = getArgValue(args, "--out") ?? "atomic-codegen-out";
    const targetArg = getArgValue(args, "--target") ?? "all";
    const asJson = args.includes("--json");

    if (!modelArg) {
      console.error("Missing required flag: --model <path>");
      process.exitCode = 1;
      return;
    }

    if (!(CODEGEN_TARGETS as readonly string[]).includes(targetArg)) {
      console.error(`Invalid --target '${targetArg}'. Expected one of: ${CODEGEN_TARGETS.join(", ")}`);
      process.exitCode = 1;
      return;
    }

    const result = await generateFromAtomicModel({
      modelPath: path.resolve(process.cwd(), modelArg),
      outDir: path.resolve(process.cwd(), outArg),
      target: targetArg as GenerateTargetOption
    });

    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    console.log(`Generated ${result.filesWritten.length} file(s) for '${result.modelName}' into ${result.outDir}`);
    console.log(`Targets: ${result.targetsGenerated.join(", ")}`);
    for (const f of result.filesWritten) {
      console.log(`  - ${f}`);
    }
    return;
  }

  if (command === "init-client") {
    const positional = getPositionalArgs(args, new Set(["--pack", "--dir", "--runtime"]));
    const clientSlug = positional[0];
    const packId = getArgValue(args, "--pack");
    const dirArg = getArgValue(args, "--dir");
    const runtimeArg = getArgValue(args, "--runtime") ?? "all";
    const asJson = args.includes("--json");

    if (!clientSlug || !CLIENT_SLUG_RE.test(clientSlug)) {
      console.error("Invalid or missing <client-slug>. Expected lowercase kebab-case matching ^[a-z0-9-]+$.");
      process.exitCode = 1;
      return;
    }

    if (!packId) {
      console.error("Missing required flag: --pack <pack-id>");
      process.exitCode = 1;
      return;
    }

    if (!(CLIENT_RUNTIMES as readonly string[]).includes(runtimeArg)) {
      console.error(`Invalid --runtime '${runtimeArg}'. Expected one of: ${CLIENT_RUNTIMES.join(", ")}`);
      process.exitCode = 1;
      return;
    }

    const packs = await loadPacksWithMembers(rootDir);
    const pack = packs.find((p) => p.id === packId);
    if (!pack) {
      console.error(`Unknown pack '${packId}'. Run 'atomic-dx packs' to list valid packs.`);
      process.exitCode = 1;
      return;
    }

    const targetDir = path.resolve(process.cwd(), dirArg ?? clientSlug);
    const runtime = runtimeArg as ClientRuntime;
    const selectedRuntimes: InstallTarget[] =
      runtime === "all" ? ["antigravity", "claude-code", "cursor", "codex", "gemini-cli"] : [runtime];
    const skillsMap = await loadPluginSkillsMap(rootDir);
    const installCommands: Record<string, string[]> = {};
    for (const rt of selectedRuntimes) {
      installCommands[rt] = buildTargetCommands(pack, rt, skillsMap);
    }

    const generatedAt = new Date().toISOString();
    const atomicDxJson = {
      schemaVersion: "1.0.0",
      clientSlug,
      pack: pack.id,
      plugins: pack.plugins,
      allowedWorkspaceRoot: ".",
      strictClientIsolation: true,
      generatedAt
    };

    const agentsPluginsJson = {
      schemaVersion: "1.0.0",
      clientSlug,
      pack: pack.id,
      displayName: pack.displayName,
      platform: pack.platform,
      generation: pack.generation,
      runtime,
      plugins: pack.plugins,
      installCommands,
      generatedAt
    };

    const atomicDxPath = path.join(targetDir, ".atomic-dx.json");
    const pluginsJsonPath = path.join(targetDir, ".agents", "plugins.json");
    const agentsMdPath = path.join(targetDir, "AGENTS.md");

    await writeTextLf(atomicDxPath, JSON.stringify(atomicDxJson, null, 2));
    await writeTextLf(pluginsJsonPath, JSON.stringify(agentsPluginsJson, null, 2));
    await writeTextLf(agentsMdPath, buildClientAgentsMd(clientSlug, pack, runtime, installCommands));

    const payload = {
      ok: true,
      clientSlug,
      pack: pack.id,
      runtime,
      plugins: pack.plugins,
      targetDir,
      filesWritten: [".atomic-dx.json", ".agents/plugins.json", "AGENTS.md"]
    };

    if (asJson) {
      console.log(JSON.stringify(payload, null, 2));
      return;
    }

    console.log(`Initialized client workspace '${clientSlug}' at ${targetDir}`);
    console.log(`Pack:    ${pack.id} (${pack.plugins.join(", ")})`);
    console.log(`Runtime: ${runtime}`);
    console.log("Files:   .atomic-dx.json, .agents/plugins.json, AGENTS.md");
    return;
  }

  if (command === "install-cmd") {
    const packId = getArgValue(args, "--pack");
    const targetArg = getArgValue(args, "--target") ?? "all";
    const asJson = args.includes("--json");

    if (!packId) {
      console.error("Missing required flag: --pack <pack-id>");
      process.exitCode = 1;
      return;
    }

    const isAll = targetArg === "all";
    const isSingleTarget = (INSTALL_TARGETS as readonly string[]).includes(targetArg);
    if (!isAll && !isSingleTarget) {
      console.error(`Invalid --target '${targetArg}'. Expected one of: all, ${INSTALL_TARGETS.join(", ")}`);
      process.exitCode = 1;
      return;
    }

    const packs = await loadPacksWithMembers(rootDir);
    const pack = packs.find((p) => p.id === packId);
    if (!pack) {
      console.error(`Unknown pack '${packId}'. Run 'atomic-dx packs' to list valid packs.`);
      process.exitCode = 1;
      return;
    }

    const skillsMap = await loadPluginSkillsMap(rootDir);
    const selectedTargets: InstallTarget[] = isAll ? [...INSTALL_TARGETS] : [targetArg as InstallTarget];
    const commands: Record<string, string[]> = {};
    for (const t of selectedTargets) {
      commands[t] = buildTargetCommands(pack, t, skillsMap);
    }

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            pack: {
              id: pack.id,
              displayName: pack.displayName,
              platform: pack.platform,
              generation: pack.generation,
              plugins: pack.plugins
            },
            target: targetArg,
            commands
          },
          null,
          2
        )
      );
      return;
    }

    console.log(`Pack:    ${pack.id} — ${pack.displayName} (${pack.platform}/${pack.generation})`);
    console.log(`Plugins: ${pack.plugins.join(", ") || "(none)"}`);
    for (const t of selectedTargets) {
      console.log(`\n[${t}]`);
      for (const cmd of commands[t]) {
        console.log(`  ${cmd}`);
      }
    }
    return;
  }

  if (command === "doctor") {
    const asJson = args.includes("--json");
    const compileResult = await compileAll(rootDir, { clean: false });
    const auditReport = await runAudit(rootDir);
    const evalReport = await runEvals(rootDir);

    const checks = [
      {
        name: "Compile & Packs",
        passed: compileResult.ok,
        details: `${compileResult.pluginsCompiled} plugin(s), ${compileResult.targets.length} target(s), ${compileResult.packs.length} pack(s), ${compileResult.errors.length} error(s)`
      },
      {
        name: "Security & SkillsBench",
        passed: auditReport.ok,
        details: `${auditReport.summary.length} plugin(s), ${auditReport.errors.length} error(s), ${auditReport.warnings.length} warning(s)`
      },
      {
        name: "Eval Harness",
        passed: evalReport.ok,
        details: `Trigger F1=${(evalReport.aggregate.triggerF1 * 100).toFixed(1)}%, Tasks=${evalReport.aggregate.tasksPassed}/${evalReport.aggregate.tasksTotal}, Collisions=${evalReport.aggregate.collisionCount}, Drift=${evalReport.aggregate.driftFlagCount}`
      }
    ];

    const ok = checks.every((c) => c.passed);

    if (asJson) {
      console.log(JSON.stringify({ ok, checks }, null, 2));
      if (!ok) process.exitCode = 1;
      return;
    }

    console.log("atomic-dx Doctor Summary");
    console.log("--------------------------------------------------------------------------------");
    console.log(`${"Check".padEnd(24)} ${"Status".padEnd(8)} Details`);
    console.log("--------------------------------------------------------------------------------");
    for (const c of checks) {
      const status = c.passed ? "PASS" : "FAIL";
      console.log(`${c.name.padEnd(24)} ${status.padEnd(8)} ${c.details}`);
    }
    console.log("--------------------------------------------------------------------------------");

    if (!compileResult.ok) {
      for (const e of compileResult.errors) {
        console.error(`[compile] ${e.plugin}${e.field ? `.${e.field}` : ""}: ${e.message}`);
      }
    }
    if (!auditReport.ok) {
      for (const e of auditReport.errors) {
        console.error(`[audit] ${e.plugin}: ${e.message}`);
      }
    }
    if (!ok) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === "packs") {
    const asJson = args.includes("--json");
    let packsData: unknown = PACK_TEMPLATES;
    try {
      const raw = await readFile(path.join(rootDir, "packs.json"), "utf8");
      packsData = JSON.parse(raw);
    } catch {
      // Fallback to template definitions before first compile
    }
    if (asJson) {
      console.log(JSON.stringify(packsData, null, 2));
      return;
    }
    const list = Array.isArray(packsData)
      ? PACK_TEMPLATES
      : ((packsData as { packs?: typeof PACK_TEMPLATES }).packs ?? PACK_TEMPLATES);
    for (const pack of list) {
      const members = "plugins" in pack && Array.isArray(pack.plugins) ? ` [${pack.plugins.join(", ")}]` : "";
      console.log(`${pack.id.padEnd(20)} (${pack.platform}/${pack.generation}) - ${pack.displayName}${members}`);
    }
    return;
  }

  if (command === "audit") {
    const report = await runAudit(rootDir);
    for (const w of report.warnings) {
      console.warn(`[warn] ${w.plugin}: ${w.message}`);
    }
    for (const e of report.errors) {
      console.error(`[error] ${e.plugin}: ${e.message}`);
    }
    console.log(
      `Audit complete: ${report.summary.length} plugin(s) scanned, ${report.errors.length} error(s), ${report.warnings.length} warning(s).`
    );
    if (!report.ok) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === "delegate") {
    const positional = getPositionalArgs(args, new Set(["--client", "--platform", "--generation", "--playbook"]));
    const clientSlug = getArgValue(args, "--client");
    const platformArg = getArgValue(args, "--platform");
    const generationArg = getArgValue(args, "--generation");
    const playbookId = getArgValue(args, "--playbook");
    const asJson = args.includes("--json");
    const objective = positional.join(" ").trim() || playbookId;

    if (!objective) {
      console.error("Missing <playbook-or-objective> or --playbook <id>. Example: atomic-dx delegate rfp-to-proposal");
      process.exitCode = 1;
      return;
    }

    if (clientSlug && !CLIENT_SLUG_RE.test(clientSlug)) {
      console.error("Invalid --client slug. Expected lowercase kebab-case matching ^[a-z0-9-]+$.");
      process.exitCode = 1;
      return;
    }

    if (platformArg && !(DELEGATE_PLATFORMS as readonly string[]).includes(platformArg)) {
      console.error(`Invalid --platform '${platformArg}'. Expected one of: ${DELEGATE_PLATFORMS.join(", ")}`);
      process.exitCode = 1;
      return;
    }

    if (generationArg && !(DELEGATE_GENERATIONS as readonly string[]).includes(generationArg)) {
      console.error(`Invalid --generation '${generationArg}'. Expected one of: ${DELEGATE_GENERATIONS.join(", ")}`);
      process.exitCode = 1;
      return;
    }

    const plan = await planDelegation({
      rootDir,
      objective,
      ...(playbookId ? { playbookId } : {}),
      ...(clientSlug ? { clientSlug } : {}),
      ...(platformArg ? { platform: platformArg as Platform } : {}),
      ...(generationArg ? { generation: generationArg as Generation } : {})
    });

    if (asJson) {
      console.log(JSON.stringify(plan, null, 2));
      return;
    }

    console.log(`Playbook:    ${plan.playbookId} — ${plan.playbookTitle}`);
    console.log(`Match:       ${plan.matchReason}`);
    if (plan.clientSlug) {
      console.log(`Client:      ${plan.clientSlug}`);
    }
    console.log(`Target:      ${plan.platform} / ${plan.generation}`);
    console.log(`Packs:       ${plan.recommendedPacks.join(", ")}`);
    if (plan.excludedConflictingPlugins.length > 0) {
      console.log(`Excluded:    ${plan.excludedConflictingPlugins.join(", ")}`);
    }
    console.log(`Checkpoints: ${plan.humanCheckpoints} human approval gate(s)`);
    console.log("\nPhases:");
    for (const phase of plan.phases) {
      const gate = phase.humanApprovalGate ? " [HUMAN GATE]" : "";
      const parallel = phase.parallelWith.length > 0 ? ` (parallel: ${phase.parallelWith.join(", ")})` : "";
      console.log(`  ${phase.step}. [${phase.ownerAgent}] [${phase.isolationBoundary}] ${phase.title}${parallel}${gate}`);
      console.log(`     skills=[${phase.skills.join(", ")}]`);
      if (phase.verifierCommand) {
        console.log(`     verify: ${phase.verifierCommand}`);
      }
    }
    console.log("\nNext Commands:");
    for (const cmd of plan.nextCommands) {
      console.log(`  ${cmd}`);
    }
    return;
  }

  if (command === "team") {
    const roleArg = getArgValue(args, "--role");
    const platformArg = getArgValue(args, "--platform");
    const asJson = args.includes("--json");
    const team = await listTeam(rootDir, {
      ...(roleArg ? { role: roleArg } : {}),
      ...(platformArg ? { platform: platformArg } : {})
    });

    const payload = {
      ok: true,
      architecture: "1 Principal FDE + 3 Isolation Boundaries",
      teamCount: team.teamCount,
      totalPlugins: team.totalPlugins,
      totalSkills: team.totalSkills,
      specialists: team.specialists
    };

    if (asJson) {
      console.log(JSON.stringify(payload, null, 2));
      return;
    }

    console.log(
      `atomic-dx Skills-First Agency (1 Principal FDE + 3 Isolation Boundaries | ${team.totalPlugins} plugins, ${team.totalSkills} progressive skills)`
    );
    console.log("--------------------------------------------------------------------------------");
    for (const s of team.specialists) {
      const caps = [
        s.capabilities.humanApprovalRequired ? "approval-gate" : "auto",
        s.capabilities.externalNetworkEgress ? "egress" : "local",
        s.capabilities.readOnly ? "read-only" : "read-write"
      ].join(",");
      console.log(
        `${s.agent.padEnd(22)} [${s.isolationBoundary.padEnd(20)}] ${s.plugin.padEnd(22)} roles=[${s.roles.join(",")}] (${caps})`
      );
    }
    return;
  }

  if (command === "eval") {
    const live = args.includes("--live");
    const pluginIdx = args.indexOf("--plugin");
    const plugin = pluginIdx !== -1 ? args[pluginIdx + 1] : undefined;
    const report = await runEvals(rootDir, { live, plugin });
    console.log(
      `Eval (${report.mode}): Recall=${report.aggregate.triggerRecall.toFixed(3)} Precision=${report.aggregate.triggerPrecision.toFixed(3)} F1=${report.aggregate.triggerF1.toFixed(3)} Tasks=${report.aggregate.tasksPassed}/${report.aggregate.tasksTotal} Collisions=${report.aggregate.collisionCount} DriftFlags=${report.aggregate.driftFlagCount}`
    );
    if (!report.ok) {
      process.exitCode = 1;
    }
    return;
  }

  console.error(`Unknown command: ${command}`);
  printUsage();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
