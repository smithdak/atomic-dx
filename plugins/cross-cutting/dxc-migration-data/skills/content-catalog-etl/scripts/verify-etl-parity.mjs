#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_ETL_REPORT = {
  pipelineId: 'enterprise-dxp-etl-run-42',
  idempotencyKey: 'etl-run-42-sha256-9f2c',
  checkpointIdempotent: true,
  resumableCursor: 'batch-0184-sha256',
  unresolvedMediaCount: 0,
  entities: [
    { type: 'dam-asset', sourceCount: 18400, targetCount: 18400, unresolvedLinks: 0 },
    { type: 'cms-page', sourceCount: 12650, targetCount: 12650, unresolvedLinks: 0 },
    { type: 'commerce-sku', sourceCount: 44200, targetCount: 44200, unresolvedLinks: 0 },
    { type: 'b2b-account', sourceCount: 3120, targetCount: 3120, unresolvedLinks: 0 },
  ],
};

function printHelp() {
  console.log(`Usage: verify-etl-parity.mjs [--file <path>] [--sample] [--help]

Validate ETL run report JSON for idempotencyKey, unresolvedMediaCount === 0,
unresolvedLinks === 0, and parityRate >= 0.995 (99.5%).`);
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

  let report = SAMPLE_ETL_REPORT;
  if (fileFlag.present && !args.includes('--sample')) {
    report = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          checkpointIdempotent: false,
          sourceCount: 0,
          targetCount: 0,
          parityPercent: 0,
          unresolvedLinks: 0,
          errors: ['ETL report JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const hasIdempotencyKey = isNonEmptyString(report.idempotencyKey);
  if (!hasIdempotencyKey) {
    errors.push('Missing or empty idempotencyKey');
  }
  const checkpointIdempotent = hasIdempotencyKey && report.checkpointIdempotent !== false;
  if (report.checkpointIdempotent === false) {
    errors.push('checkpointIdempotent must not be false');
  }

  let sourceCount = 0;
  let targetCount = 0;
  let unresolvedLinks = 0;

  if (Array.isArray(report.entities) && report.entities.length > 0) {
    for (const row of report.entities) {
      sourceCount += Number(row?.sourceCount ?? 0);
      targetCount += Number(row?.targetCount ?? 0);
      unresolvedLinks += Number(row?.unresolvedLinks ?? 0);
    }
  } else {
    sourceCount = Number(report.sourceCount ?? 0);
    targetCount = Number(report.targetCount ?? 0);
    unresolvedLinks = Number(report.unresolvedLinks ?? 0);
  }

  const unresolvedMediaCount = Number(report.unresolvedMediaCount ?? 0);
  if (!Number.isFinite(unresolvedMediaCount) || unresolvedMediaCount > 0) {
    errors.push(`unresolvedMediaCount must be 0 (got ${report.unresolvedMediaCount})`);
  }
  if (!Number.isFinite(unresolvedLinks) || unresolvedLinks > 0) {
    errors.push(`unresolvedLinks must be 0 (got ${unresolvedLinks})`);
  }

  if (!Number.isFinite(sourceCount) || sourceCount <= 0) {
    errors.push(`sourceCount must be > 0 (got ${sourceCount})`);
  }
  if (!Number.isFinite(targetCount) || targetCount < 0) {
    errors.push(`targetCount must be >= 0 (got ${targetCount})`);
  }

  const computedParityRate = sourceCount > 0 ? targetCount / sourceCount : 0;
  const parityRate =
    report.parityRate !== undefined && Number.isFinite(Number(report.parityRate))
      ? Number(report.parityRate)
      : Number(computedParityRate.toFixed(6));
  const parityPercent = Number((parityRate * 100).toFixed(2));

  if (parityRate < 0.995) {
    errors.push(`parityRate ${parityRate} < 0.995`);
  }
  if (sourceCount > 0 && (computedParityRate < 0.995 || targetCount > sourceCount * 1.005)) {
    errors.push(`sourceCount (${sourceCount}) vs targetCount (${targetCount}) parity out of 0.5% tolerance`);
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        idempotencyKey: report.idempotencyKey ?? null,
        checkpointIdempotent,
        sourceCount,
        targetCount,
        parityRate,
        parityPercent,
        unresolvedLinks,
        unresolvedMediaCount,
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
