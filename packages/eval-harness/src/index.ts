import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { evaluateSkillShiftDrift, type DriftFlag } from './drift.js';
import {
  writeScorecard,
  type EvalReport,
  type PluginEvalSummary,
} from './scorecard.js';
import { runTaskEvals } from './task-eval.js';
import { runTriggerEvals, type TriggerCollision } from './trigger-eval.js';

export {
  evaluateSkillShiftDrift,
  type DriftEvalSummary,
  type DriftFlag,
} from './drift.js';
export {
  writeScorecard,
  type EvalReport,
  type PluginEvalSummary,
} from './scorecard.js';
export {
  runTaskEvals,
  type EvalTaskSpec,
  type TaskEvalSummary,
  type TaskRunResult,
  type TasksFile,
} from './task-eval.js';
export {
  buildCatalogIndex,
  runTriggerEvals,
  type CatalogSkillDoc,
  type SkillTriggerMetrics,
  type TriggerCollision,
  type TriggerEvalSummary,
} from './trigger-eval.js';

export interface RunEvalsOptions {
  live?: boolean;
  plugin?: string;
}

/**
 * Runs Trigger F1 + cross-catalog collision analysis, deterministic task verifiers,
 * SkillShift drift checks, and updates benchmarks/scorecard.json + README.md.
 */
export async function runEvals(
  rootDir: string,
  options?: RunEvalsOptions
): Promise<EvalReport> {
  const absRoot = path.resolve(rootDir);
  const triggerSummary = await runTriggerEvals(absRoot, { plugin: options?.plugin });
  const taskSummary = await runTaskEvals(absRoot, {
    live: options?.live,
    plugin: options?.plugin,
  });
  const driftSummary = evaluateSkillShiftDrift(taskSummary.loadedTaskFiles);

  // Aggregate per plugin
  const pluginNames = new Set<string>();
  for (const s of triggerSummary.perSkill) pluginNames.add(s.plugin);
  for (const t of taskSummary.results) {
    if (t.plugin !== 'unknown') pluginNames.add(t.plugin);
  }
  for (const d of driftSummary.records) pluginNames.add(d.plugin);

  const plugins: PluginEvalSummary[] = [];
  for (const pluginName of Array.from(pluginNames).sort()) {
    const pSkills = triggerSummary.perSkill.filter((s) => s.plugin === pluginName);
    const pTasks = taskSummary.results.filter((r) => r.plugin === pluginName);
    const pDrift = driftSummary.records.filter((d) => d.plugin === pluginName);

    const tp = pSkills.reduce((s, x) => s + x.tp, 0);
    const fp = pSkills.reduce((s, x) => s + x.fp, 0);
    const fn = pSkills.reduce((s, x) => s + x.fn, 0);
    const recall = tp + fn > 0 ? tp / (tp + fn) : 1;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    const avgBase =
      pDrift.length > 0
        ? pDrift.reduce((s, x) => s + x.baselinePassAt1, 0) / pDrift.length
        : 0;
    const avgCurr =
      pDrift.length > 0
        ? pDrift.reduce((s, x) => s + x.currentPassAt1, 0) / pDrift.length
        : 0;
    const avgDelta =
      pDrift.length > 0
        ? pDrift.reduce((s, x) => s + x.deltaPassAt1, 0) / pDrift.length
        : 0;

    const hasDepFlag = pDrift.some((d) => d.status === 'candidate-for-deprecation');

    plugins.push({
      plugin: pluginName,
      skillsEvaluated: Math.max(pSkills.length, pDrift.length),
      triggerRecall: Number(recall.toFixed(4)),
      triggerPrecision: Number(precision.toFixed(4)),
      triggerF1: Number(f1.toFixed(4)),
      tasksPassed: pTasks.filter((t) => t.passed).length,
      tasksTotal: pTasks.length,
      avgBaselinePassAt1: Number(avgBase.toFixed(2)),
      avgCurrentPassAt1: Number(avgCurr.toFixed(2)),
      deltaPassAt1: Number(avgDelta.toFixed(2)),
      driftStatus: hasDepFlag ? 'candidate-for-deprecation' : 'healthy',
    });
  }

  const report: EvalReport = {
    ok: taskSummary.tasksFailed === 0,
    generatedAt: new Date().toISOString(),
    mode: options?.live ? 'live' : 'deterministic',
    aggregate: {
      pluginsEvaluated: plugins.length,
      skillsEvaluated: Math.max(
        triggerSummary.skillsEvaluated,
        driftSummary.skillsChecked
      ),
      triggerRecall: triggerSummary.recall,
      triggerPrecision: triggerSummary.precision,
      triggerF1: triggerSummary.f1,
      collisionCount: triggerSummary.collisions.length,
      tasksPassed: taskSummary.tasksPassed,
      tasksTotal: taskSummary.tasksTotal,
      driftFlagCount: driftSummary.candidateForDeprecationCount,
    },
    plugins,
    collisions: triggerSummary.collisions,
    driftFlags: driftSummary.flags,
  };

  await writeScorecard(absRoot, report, {
    updateReadme: !options?.plugin,
    updateHtml: !options?.plugin,
  });

  return report;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const live = args.includes('--live');
  const pluginFlagIdx = args.indexOf('--plugin');
  const plugin = pluginFlagIdx !== -1 ? args[pluginFlagIdx + 1] : undefined;

  const report = await runEvals(process.cwd(), { live, plugin });

  console.log(
    `Eval harness (${report.mode}): ${report.aggregate.pluginsEvaluated} plugin(s), ${report.aggregate.skillsEvaluated} skill(s), Trigger F1=${(report.aggregate.triggerF1 * 100).toFixed(1)}%, Tasks=${report.aggregate.tasksPassed}/${report.aggregate.tasksTotal}, Collisions=${report.aggregate.collisionCount}, DriftFlags=${report.aggregate.driftFlagCount}`
  );

  for (const col of report.collisions) {
    console.warn(
      `[COLLISION:${col.kind}] ${col.sourcePlugin}/${col.sourceSkill} -> ${col.collidedWithPlugin}/${col.collidedWithSkill} on "${col.prompt}"`
    );
  }

  for (const flag of report.driftFlags) {
    console.warn(
      `[DRIFT] ${flag.plugin}/${flag.skill}: deltaPassAt1=${flag.deltaPassAt1} (< 2) -> ${flag.status}`
    );
  }

  if (!report.ok) {
    process.exitCode = 1;
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  await main();
}
