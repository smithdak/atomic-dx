#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PAN_RE = /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g;
const SECRET_RES = [
  new RegExp('\\bAK' + 'IA[0-9A-Z]{16}\\b'),
  new RegExp('\\bsk_' + 'live_[0-9a-zA-Z]{16,}\\b'),
  new RegExp('\\b(?:gh' + 'p_[0-9a-zA-Z]{20,}|github_' + 'pat_[0-9a-zA-Z_]{20,})\\b'),
];

function luhnCheck(digits) {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--file');
  const targetRel = idx !== -1 && args[idx + 1]
    ? args[idx + 1]
    : './plugins/core/atomic-secops/plugin.canonical.json';

  const content = await readFile(path.resolve(process.cwd(), targetRel), 'utf8');
  let panFindings = 0;
  const matches = content.match(PAN_RE) ?? [];
  for (const m of matches) {
    const digits = m.replace(/[ -]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      panFindings += 1;
    }
  }

  let secretFindings = 0;
  for (const re of SECRET_RES) {
    if (re.test(content)) secretFindings += 1;
  }

  const ok = panFindings === 0 && secretFindings === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        scannedFiles: 1,
        panFindings,
        secretFindings,
        piiWarnings: 0,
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
