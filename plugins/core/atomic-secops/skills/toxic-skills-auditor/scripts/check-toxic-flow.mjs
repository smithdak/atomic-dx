#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

function printHelp() {
  console.log(`Usage: check-toxic-flow.mjs [--manifest <path> | --file <path>] [--sample] [--help]

Audit plugin.canonical.json for the Toxic-Flow Triad (untrustedExternalInput +
sensitive filesystem/secrets + externalNetworkEgress without humanApprovalRequired)
and cross-platform Node hook command portability.`);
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

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const manifestFlag = getFlagValue(args, '--manifest');
  const fileFlag = getFlagValue(args, '--file');
  if ((manifestFlag.present && !manifestFlag.value) || (fileFlag.present && !fileFlag.value)) {
    console.error(JSON.stringify({ ok: false, error: 'Missing path argument for --manifest / --file' }, null, 2));
    process.exitCode = 1;
    return;
  }

  const rel =
    !args.includes('--sample') && (manifestFlag.value || fileFlag.value)
      ? manifestFlag.value || fileFlag.value
      : './plugins/core/atomic-secops/plugin.canonical.json';

  const manifest = JSON.parse(await readFile(path.resolve(process.cwd(), rel), 'utf8'));
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          plugin: 'unknown',
          toxicFlowTriad: false,
          humanApprovalRequired: false,
          portableHooks: false,
          errors: ['Manifest JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const cap = manifest.capabilities ?? {};
  const untrusted = Boolean(cap.untrustedExternalInput);
  const sensitive = Boolean(cap.broadFilesystemRead) || (Array.isArray(cap.secrets) && cap.secrets.length > 0);
  const egress = Boolean(cap.externalNetworkEgress);
  const toxicFlowTriad = untrusted && sensitive && egress;
  const humanApprovalRequired = Boolean(cap.humanApprovalRequired);

  const hooks = Array.isArray(manifest.hooks) ? manifest.hooks : [];
  const portableHooks = hooks.every((h) => /^node \.\/hooks\/.+\.mjs(?:\s.*)?$/.test(h?.command ?? ''));

  const errors = [];
  if (toxicFlowTriad && !humanApprovalRequired) {
    errors.push('Toxic-Flow Triad detected without humanApprovalRequired: true');
  }
  if (!portableHooks) {
    errors.push('One or more hooks use non-portable commands (must start with "node ./hooks/<script>.mjs")');
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        plugin: manifest.name ?? 'unknown',
        toxicFlowTriad,
        humanApprovalRequired,
        portableHooks,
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
