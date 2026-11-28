#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_RAID = [
  {
    id: 'R-01',
    type: 'Risk',
    severity: 'High',
    owner: 'Client ERP Lead',
    dueDate: '2026-12-10',
    mitigation: 'Complete sandbox webhook load test before UAT entry',
  },
  {
    id: 'A-01',
    type: 'Assumption',
    severity: 'Medium',
    owner: 'DXC Migration Lead',
    dueDate: '2026-12-05',
    mitigation: 'Confirm final 301 redirect CSV freeze window',
  },
  {
    id: 'D-01',
    type: 'Dependency',
    severity: 'High',
    owner: 'Client Security',
    dueDate: '2026-12-12',
    mitigation: 'Issue production PSP delegated token keys via vault',
  },
];

function printHelp() {
  console.log(`Usage: check-raid-register.mjs [--file <path>] [--sample] [--help]

Validate SteerCo RAID register JSON ({ items: [...] } or array).
Each item requires non-empty: id, type, severity, owner, dueDate, mitigation.`);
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

  let items = SAMPLE_RAID;
  if (fileFlag.present && !args.includes('--sample')) {
    const raw = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
    if (Array.isArray(raw)) {
      items = raw;
    } else if (raw && typeof raw === 'object' && Array.isArray(raw.items)) {
      items = raw.items;
    } else {
      console.log(
        JSON.stringify(
          {
            ok: false,
            itemCount: 0,
            highSeverityCount: 0,
            unownedCount: 0,
            overallRag: 'Red',
            errors: ['RAID register JSON must be an array or an object with an items array'],
          },
          null,
          2
        )
      );
      process.exitCode = 1;
      return;
    }
  }

  const errors = [];
  if (items.length === 0) {
    errors.push('RAID register must contain at least one item');
  }

  let unownedCount = 0;
  let highSeverityCount = 0;
  const requiredFields = ['id', 'type', 'severity', 'owner', 'dueDate', 'mitigation'];

  items.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      unownedCount += 1;
      errors.push(`Item[${index}] must be an object`);
      return;
    }
    const missing = requiredFields.filter((field) => !isNonEmptyString(item[field]));
    if (!isNonEmptyString(item.owner) || !isNonEmptyString(item.dueDate) || !isNonEmptyString(item.mitigation)) {
      unownedCount += 1;
    }
    if (missing.length > 0) {
      errors.push(`Item[${index}] (${item.id ?? 'unknown'}) missing required fields: ${missing.join(', ')}`);
    }
    const sev = String(item.severity ?? '').trim().toLowerCase();
    if (sev === 'high' || sev === 'critical') {
      highSeverityCount += 1;
    }
  });

  const ok = errors.length === 0 && unownedCount === 0 && items.length > 0;
  const overallRag = !ok ? 'Red' : highSeverityCount > 0 ? 'Amber' : 'Green';

  console.log(
    JSON.stringify(
      {
        ok,
        itemCount: items.length,
        highSeverityCount,
        unownedCount,
        overallRag,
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
