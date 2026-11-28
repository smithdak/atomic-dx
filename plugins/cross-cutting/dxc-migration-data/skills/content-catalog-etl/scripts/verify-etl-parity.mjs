#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_ETL_REPORT = {
  pipelineId: "enterprise-dxp-etl-run-42",
  checkpointIdempotent: true,
  resumableCursor: "batch-0184-sha256",
  entities: [
    { type: "dam-asset", sourceCount: 18400, targetCount: 18400, unresolvedLinks: 0 },
    { type: "cms-page", sourceCount: 12650, targetCount: 12650, unresolvedLinks: 0 },
    { type: "commerce-sku", sourceCount: 44200, targetCount: 44200, unresolvedLinks: 0 },
    { type: "b2b-account", sourceCount: 3120, targetCount: 3120, unresolvedLinks: 0 }
  ]
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let report = SAMPLE_ETL_REPORT;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    report = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  let sourceCount = 0;
  let targetCount = 0;
  let unresolvedLinks = 0;

  for (const row of report.entities ?? []) {
    sourceCount += Number(row.sourceCount ?? 0);
    targetCount += Number(row.targetCount ?? 0);
    unresolvedLinks += Number(row.unresolvedLinks ?? 0);
  }

  const parityPercent = sourceCount > 0 ? Number(((targetCount / sourceCount) * 100).toFixed(2)) : 0;
  const checkpointIdempotent = Boolean(report.checkpointIdempotent);
  const ok = checkpointIdempotent && sourceCount > 0 && parityPercent >= 99.9 && unresolvedLinks === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        checkpointIdempotent,
        sourceCount,
        targetCount,
        parityPercent,
        unresolvedLinks
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
