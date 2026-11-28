#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { compileAll, PACK_TEMPLATES } from "@atomic-dx/compiler";
import { runAudit } from "@atomic-dx/security-scanner";
import { runEvals } from "@atomic-dx/eval-harness";
import { detectProject } from "./detect.js";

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
  atomic-dx audit                    Run SkillsBench, AAIF, portability, and toxic-flow security audit
  atomic-dx eval [--live] [--plugin <name>]
                                     Run cross-catalog trigger F1, deterministic tasks, and drift evals`);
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
