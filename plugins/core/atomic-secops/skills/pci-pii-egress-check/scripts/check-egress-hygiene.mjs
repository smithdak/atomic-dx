#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PAN_RE = /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g;

const SECRET_DETECTORS = [
  { code: 'AWS_ACCESS_KEY', regex: new RegExp('\\bAK' + 'IA[0-9A-Z]{16}\\b') },
  { code: 'STRIPE_KEY', regex: new RegExp('\\b(?:sk|rk)_' + 'live_[0-9a-zA-Z]{16,}\\b') },
  { code: 'GITHUB_TOKEN', regex: new RegExp('\\b(?:gh' + 'p_[0-9a-zA-Z]{20,}|gh' + 'o_[0-9a-zA-Z]{20,}|github_' + 'pat_[0-9a-zA-Z_]{20,})\\b') },
  { code: 'PEM_PRIVATE_KEY', regex: new RegExp('-----BEGIN\\s+(?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE ' + 'KEY-----') },
];

const SSN_RE = /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g;

function printHelp() {
  console.log(`Usage: check-egress-hygiene.mjs [--file <path>] [--sample] [--help]

Scan a text or JSON file for Luhn-valid payment card numbers (PANs),
AWS/GitHub/Stripe key patterns, PEM private keys, and PII warnings.`);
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

  const targetRel =
    fileFlag.present && !args.includes('--sample')
      ? fileFlag.value
      : './plugins/core/atomic-secops/plugin.canonical.json';

  const content = await readFile(path.resolve(process.cwd(), targetRel), 'utf8');
  const findingCodes = [];

  let panFindings = 0;
  const matches = content.match(PAN_RE) ?? [];
  for (const m of matches) {
    const digits = m.replace(/[ -]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      panFindings += 1;
    }
  }
  if (panFindings > 0) findingCodes.push('LUHN_VALID_PAN');

  let secretFindings = 0;
  for (const detector of SECRET_DETECTORS) {
    if (detector.regex.test(content)) {
      secretFindings += 1;
      findingCodes.push(detector.code);
    }
  }

  const ssnMatches = content.match(SSN_RE) ?? [];
  const piiWarnings = ssnMatches.length;

  const ok = panFindings === 0 && secretFindings === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        scannedFiles: 1,
        panFindings,
        secretFindings,
        piiWarnings,
        findingCodes,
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
