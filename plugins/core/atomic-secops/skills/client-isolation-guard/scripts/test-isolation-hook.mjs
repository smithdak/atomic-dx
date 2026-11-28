#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';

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

async function main() {
  const hookPath = path.resolve(
    process.cwd(),
    'plugins/core/atomic-secops/hooks/client-isolation-guard.mjs'
  );

  // Build synthetic sensitive values dynamically so static source remains clean
  const samplePan = ['4111', '1111', '1111', '1111'].join('');
  const sampleLiveKey = ['sk', 'live', '51TestKeyMaterial9999'].join('_');

  const cases = [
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
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
