import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { DriftFlag } from './drift.js';
import type { TriggerCollision } from './trigger-eval.js';

export interface PluginEvalSummary {
  plugin: string;
  skillsEvaluated: number;
  triggerRecall: number;
  triggerPrecision: number;
  triggerF1: number;
  tasksPassed: number;
  tasksTotal: number;
  avgBaselinePassAt1: number;
  avgCurrentPassAt1: number;
  deltaPassAt1: number;
  driftStatus: 'healthy' | 'candidate-for-deprecation';
}

export interface EvalReport {
  ok: boolean;
  generatedAt: string;
  mode: 'deterministic' | 'live';
  aggregate: {
    pluginsEvaluated: number;
    skillsEvaluated: number;
    triggerRecall: number;
    triggerPrecision: number;
    triggerF1: number;
    collisionCount: number;
    tasksPassed: number;
    tasksTotal: number;
    driftFlagCount: number;
  };
  plugins: PluginEvalSummary[];
  collisions: TriggerCollision[];
  driftFlags: DriftFlag[];
}

const START_MARKER = '<!-- SCORECARD:START -->';
const END_MARKER = '<!-- SCORECARD:END -->';

function formatPercent(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}

function buildScorecardMarkdown(report: EvalReport): string {
  const lines: string[] = [];
  lines.push(
    `**Last evaluated:** ${report.generatedAt} | **Mode:** \`${report.mode}\` | **Trigger F1:** ${formatPercent(report.aggregate.triggerF1)} | **Tasks:** ${report.aggregate.tasksPassed}/${report.aggregate.tasksTotal} | **Collisions:** ${report.aggregate.collisionCount} | **Drift Flags:** ${report.aggregate.driftFlagCount}`
  );
  lines.push('');

  if (report.plugins.length === 0) {
    lines.push('_No plugins evaluated yet._');
    return lines.join('\n');
  }

  lines.push('| Plugin | Skills | Trigger Recall | Precision | F1 | Tasks | Baseline -> Current (Delta) | Drift |');
  lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const p of report.plugins) {
    const deltaSign = p.deltaPassAt1 >= 0 ? '+' : '';
    const driftLabel = p.driftStatus === 'healthy' ? 'healthy' : 'candidate-for-deprecation';
    lines.push(
      `| \`${p.plugin}\` | ${p.skillsEvaluated} | ${formatPercent(p.triggerRecall)} | ${formatPercent(p.triggerPrecision)} | ${formatPercent(p.triggerF1)} | ${p.tasksPassed}/${p.tasksTotal} | ${p.avgBaselinePassAt1.toFixed(1)}% -> ${p.avgCurrentPassAt1.toFixed(1)}% (${deltaSign}${p.deltaPassAt1.toFixed(1)}%) | ${driftLabel} |`
    );
  }

  return lines.join('\n');
}

/**
 * Writes benchmarks/scorecard.json and updates README.md between
 * <!-- SCORECARD:START --> and <!-- SCORECARD:END --> while preserving all other content.
 */
export async function writeScorecard(
  rootDir: string,
  report: EvalReport,
  options?: { updateReadme?: boolean }
): Promise<void> {
  const benchmarksDir = path.join(rootDir, 'benchmarks');
  await fs.mkdir(benchmarksDir, { recursive: true });

  const scorecardPath = path.join(benchmarksDir, 'scorecard.json');
  await fs.writeFile(scorecardPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  if (options?.updateReadme === false) {
    return;
  }

  const readmePath = path.join(rootDir, 'README.md');
  let readmeContent: string;
  try {
    readmeContent = await fs.readFile(readmePath, 'utf8');
  } catch {
    return;
  }

  const startIdx = readmeContent.indexOf(START_MARKER);
  const endIdx = readmeContent.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return;
  }

  const before = readmeContent.slice(0, startIdx + START_MARKER.length);
  const after = readmeContent.slice(endIdx);
  const table = buildScorecardMarkdown(report);
  const updated = `${before}\n${table}\n${after}`.replace(/\r\n/g, '\n');

  await fs.writeFile(readmePath, updated, 'utf8');
}
