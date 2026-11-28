#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const REQUIRED_KEYS = [
  'name',
  'displayName',
  'version',
  'description',
  'platform',
  'generation',
  'supportedVersions',
  'conflictsWith',
  'roles',
  'skills',
  'hooks',
  'mcpServers',
  'capabilities',
];

const TARGETS = ['skills-sh', 'antigravity', 'claude-code', 'cursor', 'codex', 'gemini-cli'];

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--manifest');
  const manifestRel = idx !== -1 && args[idx + 1]
    ? args[idx + 1]
    : './plugins/core/atomic-core/plugin.canonical.json';

  const manifestAbs = path.resolve(process.cwd(), manifestRel);
  const raw = await readFile(manifestAbs, 'utf8');
  const manifest = JSON.parse(raw);

  const missingKeys = REQUIRED_KEYS.filter((k) => manifest[k] === undefined);
  const suggestedPromptsOk =
    manifest.suggestedPrompts === undefined ||
    (Array.isArray(manifest.suggestedPrompts) && manifest.suggestedPrompts.length <= 3);

  const ok = missingKeys.length === 0 && suggestedPromptsOk && !raw.includes('\r\n');

  console.log(
    JSON.stringify(
      {
        ok,
        plugin: manifest.name ?? null,
        targetsReady: TARGETS,
        skillCount: Array.isArray(manifest.skills) ? manifest.skills.length : 0,
        missingKeys,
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
