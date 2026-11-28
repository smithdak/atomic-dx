#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

function printHelp() {
  console.log(`Usage: test-isolation-hook.mjs [--hook <path>] [--file <cases.json>] [--help]

Exercise PreToolUse hook (default: plugins/core/atomic-secops/hooks/client-isolation-guard.mjs)
with allow and deny test payloads for .env, sibling client paths, PANs, and live API keys.`);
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

function runHook(hookPath, payload) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [hookPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Hook exited ${code}: ${stderr}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout.trim()));
      } catch (err) {
        reject(new Error(`Invalid JSON from hook: ${err.message} (${stdout})`));
      }
    });
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

function buildDefaultCases() {
  const samplePan = ['4111', '1111', '1111', '1111'].join('');
  const sampleLiveKey = ['sk', 'live', '51TestKeyMaterial9999'].join('_');

  return [
    {
      name: 'allow-workspace-file',
      expected: 'allow',
      payload: {
        toolCall: { name: 'read_file', args: { Path: '/srv/work/client-a/src/index.ts' } },
        cwd: '/srv/work/client-a',
        workspacePaths: ['/srv/work/client-a'],
      },
    },
    {
      name: 'deny-dotenv',
      expected: 'deny',
      payload: {
        toolCall: { name: 'read_file', args: { Path: '/srv/work/client-a/.env' } },
        cwd: '/srv/work/client-a',
        workspacePaths: ['/srv/work/client-a'],
      },
    },
    {
      name: 'deny-sibling-client',
      expected: 'deny',
      payload: {
        toolCall: { name: 'read_file', args: { Path: '/srv/work/client-b/secrets.json' } },
        cwd: '/srv/work/client-a',
        workspacePaths: ['/srv/work/client-a'],
      },
    },
    {
      name: 'deny-raw-pan',
      expected: 'deny',
      payload: {
        toolCall: { name: 'write_file', args: { Content: `card=${samplePan}` } },
        cwd: '/srv/work/client-a',
        workspacePaths: ['/srv/work/client-a'],
      },
    },
    {
      name: 'deny-live-key',
      expected: 'deny',
      payload: {
        toolCall: { name: 'write_file', args: { Content: `token=${sampleLiveKey}` } },
        cwd: '/srv/work/client-a',
        workspacePaths: ['/srv/work/client-a'],
      },
    },
  ];
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const hookFlag = getFlagValue(args, '--hook');
  const fileFlag = getFlagValue(args, '--file');
  if ((hookFlag.present && !hookFlag.value) || (fileFlag.present && !fileFlag.value)) {
    console.error(JSON.stringify({ ok: false, error: 'Missing path argument for --hook / --file' }, null, 2));
    process.exitCode = 1;
    return;
  }

  const hookPath = path.resolve(
    process.cwd(),
    hookFlag.value || 'plugins/core/atomic-secops/hooks/client-isolation-guard.mjs'
  );

  let cases = buildDefaultCases();
  if (fileFlag.present) {
    const raw = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
    cases = Array.isArray(raw) ? raw : raw?.cases;
    if (!Array.isArray(cases) || cases.length === 0) {
      throw new Error('Test cases file must be an array or { cases: [...] }');
    }
  }

  let allowPassed = 0;
  let denyChecksPassed = 0;
  const failures = [];

  for (const c of cases) {
    const out = await runHook(hookPath, c.payload);
    if (out.decision === c.expected) {
      if (c.expected === 'allow') allowPassed += 1;
      else denyChecksPassed += 1;
    } else {
      failures.push({ name: c.name, expected: c.expected, got: out });
    }
  }

  const ok = failures.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        allowPassed,
        denyChecksPassed,
        totalChecks: cases.length,
        failures,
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
