#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--manifest');
  const rel = idx !== -1 && args[idx + 1]
    ? args[idx + 1]
    : './plugins/core/atomic-secops/plugin.canonical.json';

  const manifest = JSON.parse(await readFile(path.resolve(process.cwd(), rel), 'utf8'));
  const cap = manifest.capabilities ?? {};
  const untrusted = Boolean(cap.untrustedExternalInput);
  const sensitive = Boolean(cap.broadFilesystemRead) || (Array.isArray(cap.secrets) && cap.secrets.length > 0);
  const egress = Boolean(cap.externalNetworkEgress);
  const toxicFlowTriad = untrusted && sensitive && egress;
  const humanApprovalRequired = Boolean(cap.humanApprovalRequired);

  const hooks = Array.isArray(manifest.hooks) ? manifest.hooks : [];
  const portableHooks = hooks.every((h) => /^node \.\/hooks\/.+\.mjs(?:\s.*)?$/.test(h.command ?? ''));

  const ok = (!toxicFlowTriad || humanApprovalRequired) && portableHooks;
  console.log(
    JSON.stringify(
      {
        ok,
        plugin: manifest.name ?? 'unknown',
        toxicFlowTriad,
        humanApprovalRequired,
        portableHooks,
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
