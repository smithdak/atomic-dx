#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--tasks');
  const tasksRel = idx !== -1 && args[idx + 1]
    ? args[idx + 1]
    : './plugins/core/atomic-core/skills/skillshift-drift-audit/evals/tasks.json';

  const raw = await readFile(path.resolve(process.cwd(), tasksRel), 'utf8');
  const data = JSON.parse(raw);
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];

  const avgBase = tasks.length
    ? tasks.reduce((s, t) => s + t.baselinePassAt1, 0) / tasks.length
    : 0;
  const avgCurr = tasks.length
    ? tasks.reduce((s, t) => s + t.targetPassAt1, 0) / tasks.length
    : 0;

  const baselinePassAt1 = data.drift?.baselinePassAt1 ?? Number(avgBase.toFixed(2));
  const currentPassAt1 = data.drift?.currentPassAt1 ?? Number(avgCurr.toFixed(2));
  const deltaPassAt1 =
    data.drift?.deltaPassAt1 ?? Number((currentPassAt1 - baselinePassAt1).toFixed(2));
  const status = deltaPassAt1 < 2 ? 'candidate-for-deprecation' : 'healthy';

  const result = {
    ok: status === 'healthy',
    plugin: data.plugin ?? 'unknown',
    skill: data.skill ?? 'unknown',
    baselinePassAt1,
    currentPassAt1,
    deltaPassAt1,
    status,
  };

  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
