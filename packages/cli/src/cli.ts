#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { compileAll, discoverPlugins, PACK_TEMPLATES, resolvePacks, type PackDefinition } from "@atomic-dx/compiler";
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

type InstallTarget = (typeof INSTALL_TARGETS)[number];

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  const val = args[idx + 1];
  return val.startsWith("-") ? undefined : val;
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
  atomic-dx packs [--json]           List all 16 Role+Generation packs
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
