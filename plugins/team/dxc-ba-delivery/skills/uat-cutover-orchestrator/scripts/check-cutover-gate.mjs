#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_CUTOVER_PLAN = {
  releaseId: 'dxp-prod-cutover-2026-q4',
  openSev1Count: 0,
  openSev2Count: 0,
  uatApproved: true,
  dnsTtlSeconds: 60,
  redirectParityVerified: true,
  rollbackTested: true,
  rollbackReady: true,
  rollbackRunbook: 'runbooks/prod-cutover-rollback.md',
  checklist: [
    { id: 'CUT-01', task: 'Freeze redirect map and verify 301 parity', owner: 'DXC Migration Lead', verified: true },
    { id: 'CUT-02', task: 'Lower DNS TTL to <= 60s ahead of cutover window', owner: 'Platform Infra Lead', verified: true },
    { id: 'CUT-03', task: 'Rehearse and sign off rollback runbook in staging', owner: 'Release Manager', verified: true },
  ],
};

function printHelp() {
  console.log(`Usage: check-cutover-gate.mjs [--file <path>] [--sample] [--help]

Validate UAT & production cutover gate JSON.
Requires non-empty checklist (each with owner + verified: true), rollbackReady: true,
zero open Sev-1/2 defects, UAT approval, and DNS TTL <= 60s.`);
}

function getFlagValue(args, flag) {
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return { present: true, value: eq.slice(flag.length + 1) };
  const idx = args.indexOf(flag);
  if (idx === -1) return { present: false, value: null };
  const next = args[idx + 1];
  if (!next || next.startsWith('-')) return { present: true, value: '' };
  return { present: true, value: next };
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const fileFlag = getFlagValue(args, '--file');
  if (fileFlag.present && !fileFlag.value) {
    console.error(JSON.stringify({ ok: false, error: '--file requires a path argument' }, null, 2));
    process.exitCode = 1;
    return;
  }

  let plan = SAMPLE_CUTOVER_PLAN;
  if (fileFlag.present && !args.includes('--sample')) {
    plan = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          uatApproved: false,
          dnsTtlLowered: false,
          rollbackReady: false,
          rollbackTested: false,
          goDecision: 'NO-GO',
          errors: ['Cutover plan JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const openSev1Count = Number(plan.openSev1Count ?? 0);
  const openSev2Count = Number(plan.openSev2Count ?? 0);
  if (!Number.isFinite(openSev1Count) || openSev1Count !== 0) {
    errors.push(`openSev1Count must be 0 (got ${plan.openSev1Count})`);
  }
  if (!Number.isFinite(openSev2Count) || openSev2Count !== 0) {
    errors.push(`openSev2Count must be 0 (got ${plan.openSev2Count})`);
  }

  const uatApproved = plan.uatApproved === true;
  if (!uatApproved) {
    errors.push('uatApproved must be true');
  }

  const dnsTtlSeconds = plan.dnsTtlSeconds !== undefined ? Number(plan.dnsTtlSeconds) : null;
  const dnsTtlLowered =
    dnsTtlSeconds !== null
      ? Number.isFinite(dnsTtlSeconds) && dnsTtlSeconds > 0 && dnsTtlSeconds <= 60
      : plan.dnsTtlLowered === true;
  if (!dnsTtlLowered) {
    errors.push(`dnsTtlSeconds must be <= 60 (got ${plan.dnsTtlSeconds ?? 'missing'})`);
  }

  if (plan.redirectParityVerified === false) {
    errors.push('redirectParityVerified must not be false');
  }

  const rollbackReady = plan.rollbackReady === true;
  if (!rollbackReady) {
    errors.push('rollbackReady must be true');
  }
  if (plan.rollbackRunbook !== undefined && !isNonEmptyString(plan.rollbackRunbook)) {
    errors.push('rollbackRunbook must be a non-empty string when provided');
  }
  const rollbackTested = plan.rollbackTested !== undefined ? plan.rollbackTested === true : rollbackReady;
  if (!rollbackTested) {
    errors.push('rollbackTested must be true');
  }

  const checklist = Array.isArray(plan.checklist)
    ? plan.checklist
    : Array.isArray(plan.items)
      ? plan.items
      : null;

  if (!Array.isArray(checklist) || checklist.length === 0) {
    errors.push('checklist must be a non-empty array');
  } else {
    checklist.forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`checklist[${index}] must be an object`);
        return;
      }
      if (!isNonEmptyString(item.owner)) {
        errors.push(`checklist[${index}] (${item.id ?? item.task ?? 'item'}) is missing owner`);
      }
      if (item.verified !== true) {
        errors.push(`checklist[${index}] (${item.id ?? item.task ?? 'item'}) must have verified === true`);
      }
    });
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        uatApproved,
        dnsTtlLowered,
        rollbackReady,
        rollbackTested,
        checklistCount: Array.isArray(checklist) ? checklist.length : 0,
        goDecision: ok ? 'GO' : 'NO-GO',
        errors,
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exitCode = 1;
});
