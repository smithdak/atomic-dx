#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_BRIEF = {
  clientIndustry: 'Global B2B2C Manufacturing',
  targetWindow: 'Q3 2027',
  stakeholders: [
    { role: 'VP Digital Commerce', owner: 'Executive Sponsor' },
    { role: 'Enterprise Architect', owner: 'Client IT Lead' },
    { role: 'VP Merchandising', owner: 'Editorial & Catalog Owner' },
  ],
  integrationInventory: [
    { system: 'SAP S/4HANA', domain: 'ERP', pattern: 'Async Outbox + DLQ' },
    { system: 'Akeneo PIM', domain: 'PIM', pattern: 'Delta Webhook' },
    { system: 'Adyen + Stripe', domain: 'PSP', pattern: 'Tokenized Delegated Checkout' },
  ],
  requirements: [
    { id: 'REQ-01', domain: 'Content', priority: 'Must', summary: 'Multi-brand localized landing pages across 12 locales' },
    { id: 'REQ-02', domain: 'Commerce', priority: 'Must', summary: 'B2B account contract pricing and delegated agentic checkout' },
    { id: 'REQ-03', domain: 'Migration', priority: 'Should', summary: 'Zero-drop 301 redirect parity for 85,000 legacy URLs' },
  ],
  nonFunctional: {
    wcagTarget: '2.2-AA',
    pciScope: 'tokenized-saq-a',
    lcpTargetMs: 1800,
    availabilitySla: '99.95%',
  },
  successMetrics: [
    { metric: 'Checkout Conversion Lift', target: '+15% within 90 days' },
    { metric: 'Edge LCP p75', target: '<= 1800 ms' },
    { metric: 'SEO Organic Traffic Retention', target: '>= 99% post-cutover' },
  ],
  openQuestions: [
    { id: 'OQ-01', owner: 'Client IT', question: 'Confirm ERP inventory webhook latency SLA' },
  ],
};

function printHelp() {
  console.log(`Usage: validate-discovery-brief.mjs [--file <path>] [--sample] [--help]

Validate an RFP discovery brief JSON file.
Requires non-empty requirements, stakeholders, integrationInventory/integrations,
non-functional SLAs (wcagTarget, pciScope, lcpTargetMs, availabilitySla), and successMetrics.`);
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

  const brief =
    fileFlag.present && !args.includes('--sample')
      ? JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'))
      : DEFAULT_BRIEF;

  if (!brief || typeof brief !== 'object' || Array.isArray(brief)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          requirementCount: 0,
          openQuestionCount: 0,
          hasNfrBaseline: false,
          errors: ['Discovery brief JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const requirements = Array.isArray(brief.requirements) ? brief.requirements : [];
  const openQuestions = Array.isArray(brief.openQuestions) ? brief.openQuestions : [];
  const stakeholders = Array.isArray(brief.stakeholders) ? brief.stakeholders : [];
  const integrations = Array.isArray(brief.integrationInventory)
    ? brief.integrationInventory
    : Array.isArray(brief.integrations)
      ? brief.integrations
      : [];
  const successMetrics = Array.isArray(brief.successMetrics)
    ? brief.successMetrics
    : Array.isArray(brief.kpis)
      ? brief.kpis
      : [];

  if (requirements.length === 0) errors.push('Missing or empty requirements array');
  if (stakeholders.length === 0) errors.push('Missing or empty stakeholders array');
  if (integrations.length === 0) errors.push('Missing or empty integrationInventory/integrations array');
  if (successMetrics.length === 0) errors.push('Missing or empty successMetrics array');

  const nfr = brief.nonFunctional ?? brief.nfrSlas ?? brief.slas;
  const hasWcag = Boolean(nfr && isNonEmptyString(nfr.wcagTarget));
  const hasPci = Boolean(nfr && (isNonEmptyString(nfr.pciScope) || isNonEmptyString(nfr.securityBaseline)));
  const hasLcp = Boolean(
    nfr &&
      ((typeof nfr.lcpTargetMs === 'number' && Number.isFinite(nfr.lcpTargetMs) && nfr.lcpTargetMs > 0) ||
        (typeof nfr.latencySlaMs === 'number' && Number.isFinite(nfr.latencySlaMs) && nfr.latencySlaMs > 0))
  );
  const hasSla = Boolean(
    nfr && (isNonEmptyString(nfr.availabilitySla) || isNonEmptyString(nfr.uptimeSla) || isNonEmptyString(nfr.sla))
  );
  const hasNfrBaseline = hasWcag && hasPci && hasLcp && hasSla;
  if (!hasNfrBaseline) {
    errors.push('nonFunctional must include wcagTarget, pciScope, lcpTargetMs, and availabilitySla');
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        requirementCount: requirements.length,
        openQuestionCount: openQuestions.length,
        stakeholderCount: stakeholders.length,
        integrationCount: integrations.length,
        successMetricCount: successMetrics.length,
        hasNfrBaseline,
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
