import type { TasksFile } from './task-eval.js';

export interface DriftFlag {
  plugin: string;
  skill: string;
  baselinePassAt1: number;
  currentPassAt1: number;
  deltaPassAt1: number;
  status: 'healthy' | 'candidate-for-deprecation';
  lastEvaluated?: string;
  modelMatrix?: Record<string, number>;
}

export interface DriftEvalSummary {
  skillsChecked: number;
  candidateForDeprecationCount: number;
  records: DriftFlag[];
  flags: DriftFlag[];
}

/**
 * SkillShift Drift Evaluator:
 * Inspects drift metadata / baseline deltas and flags any skill with deltaPassAt1 < 2
 * as `candidate-for-deprecation`.
 */
export function evaluateSkillShiftDrift(
  loadedTaskFiles: Array<{ filePath: string; data: TasksFile }>
): DriftEvalSummary {
  const records: DriftFlag[] = [];

  for (const { data } of loadedTaskFiles) {
    const tasks = data.tasks ?? [];
    const avgBaseline =
      tasks.length > 0
        ? tasks.reduce((sum, t) => sum + t.baselinePassAt1, 0) / tasks.length
        : 0;
    const avgTarget =
      tasks.length > 0
        ? tasks.reduce((sum, t) => sum + t.targetPassAt1, 0) / tasks.length
        : 0;

    const drift = data.drift;
    const baseline = drift?.baselinePassAt1 ?? Number(avgBaseline.toFixed(2));
    const current = drift?.currentPassAt1 ?? Number(avgTarget.toFixed(2));
    const delta =
      drift?.deltaPassAt1 !== undefined
        ? drift.deltaPassAt1
        : Number((current - baseline).toFixed(2));

    const status: DriftFlag['status'] =
      delta < 2 ? 'candidate-for-deprecation' : 'healthy';

    records.push({
      plugin: data.plugin,
      skill: data.skill,
      baselinePassAt1: baseline,
      currentPassAt1: current,
      deltaPassAt1: delta,
      status,
      lastEvaluated: drift?.lastEvaluated,
      modelMatrix: drift?.modelMatrix,
    });
  }

  const flags = records.filter((r) => r.status === 'candidate-for-deprecation');

  return {
    skillsChecked: records.length,
    candidateForDeprecationCount: flags.length,
    records,
    flags,
  };
}
