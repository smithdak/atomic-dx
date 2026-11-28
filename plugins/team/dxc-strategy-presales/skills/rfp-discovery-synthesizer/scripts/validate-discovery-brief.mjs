#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_BRIEF = {
  clientIndustry: 'Global B2B2C Manufacturing',
  targetWindow: 'Q3 2027',
  requirements: [
    { id: 'REQ-01', domain: 'Content', priority: 'Must', summary: 'Multi-brand localized landing pages across 12 locales' },
    { id: 'REQ-02', domain: 'Commerce', priority: 'Must', summary: 'B2B account contract pricing and delegated agentic checkout' },
    { id: 'REQ-03', domain: 'Migration', priority: 'Should', summary: 'Zero-drop 301 redirect parity for 85,000 legacy URLs' },
  ],
  nonFunctional: {
    wcagTarget: '2.2-AA',
    pciScope: 'tokenized-saq-a',
    lcpTargetMs: 1800,
  },
  openQuestions: [
    { id: 'OQ-01', owner: 'Client IT', question: 'Confirm ERP inventory webhook latency SLA' },
  ],
};

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--file');
  const brief =
    idx !== -1 && args[idx + 1]
      ? JSON.parse(await readFile(path.resolve(process.cwd(), args[idx + 1]), 'utf8'))
      : DEFAULT_BRIEF;

  const requirementCount = Array.isArray(brief.requirements) ? brief.requirements.length : 0;
  const openQuestionCount = Array.isArray(brief.openQuestions) ? brief.openQuestions.length : 0;
  const hasNfrBaseline = Boolean(
    brief.nonFunctional &&
      brief.nonFunctional.wcagTarget &&
      brief.nonFunctional.pciScope &&
      brief.nonFunctional.lcpTargetMs
  );

  const ok = requirementCount > 0 && hasNfrBaseline;
  console.log(
    JSON.stringify(
      {
        ok,
        requirementCount,
        openQuestionCount,
        hasNfrBaseline,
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
