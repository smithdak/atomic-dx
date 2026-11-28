#!/usr/bin/env node
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

function printHelp() {
  console.log(`Usage: estimate-footprint.mjs [--dir <path> | --file <path>] [--help]

Estimate DXP platform, complexity tier, and SOW delivery workstreams
from a target repository directory or project manifest JSON file.`);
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

async function walkFiles(dir, acc = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.git') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walkFiles(full, acc);
    } else if (e.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function detectPlatform(relNames, combinedText) {
  let platformGuess = 'universal';
  let isLegacy = false;

  if (relNames.some((n) => n.includes('sitecore.config') || n.includes('xmcloud.build')) || /@sitecore-content-sdk/i.test(combinedText)) {
    platformGuess = 'sitecore-ai';
  } else if (relNames.some((n) => n.includes('packages.config')) || /SitecoreXp|net48/i.test(combinedText)) {
    platformGuess = 'sitecore-xp-legacy';
    isLegacy = true;
  } else if (/EPiServer\.Find|Cms12|net8\.0/i.test(combinedText) && /Optimizely|EPiServer/i.test(combinedText)) {
    platformGuess = 'optimizely-cms12-legacy';
    isLegacy = true;
  } else if (/Optimizely/i.test(combinedText)) {
    platformGuess = 'optimizely-cms13';
  } else if (relNames.some((n) => n.startsWith('App_Plugins/')) || /Umbraco13/i.test(combinedText)) {
    platformGuess = 'umbraco-13-legacy';
    isLegacy = true;
  } else if (relNames.some((n) => n.startsWith('Client/')) || /Umbraco17/i.test(combinedText)) {
    platformGuess = 'umbraco-17';
  }

  return { platformGuess, isLegacy };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const dirFlag = getFlagValue(args, '--dir');
  const fileFlag = getFlagValue(args, '--file');
  if ((dirFlag.present && !dirFlag.value) || (fileFlag.present && !fileFlag.value)) {
    console.error(JSON.stringify({ ok: false, error: 'Missing path argument for --dir / --file' }, null, 2));
    process.exitCode = 1;
    return;
  }

  let targetRel = './benchmarks/fixtures/sitecore-ai-content-sdk';
  let files = [];
  let relNames = [];
  let combinedText = '';

  if (fileFlag.present) {
    targetRel = fileFlag.value;
    const absFile = path.resolve(process.cwd(), targetRel);
    const info = await stat(absFile);
    if (!info.isFile()) {
      throw new Error(`--file target is not a file: ${targetRel}`);
    }
    files = [absFile];
    relNames = [path.basename(absFile)];
    combinedText = await readFile(absFile, 'utf8');
  } else {
    if (dirFlag.present) targetRel = dirFlag.value;
    const targetAbs = path.resolve(process.cwd(), targetRel);
    files = await walkFiles(targetAbs);
    relNames = files.map((f) => path.relative(targetAbs, f).replace(/\\/g, '/'));
    combinedText = (
      await Promise.all(files.slice(0, 25).map((f) => readFile(f, 'utf8').catch(() => '')))
    ).join('\n');
  }

  const { platformGuess, isLegacy } = detectPlatform(relNames, combinedText);
  const complexityTier = isLegacy
    ? 'remediation'
    : files.length >= 6
      ? 'enterprise'
      : 'standard';

  const estimatedWorkstreams = [
    { name: 'Discovery & Architecture', roles: ['strategy', 'architect'], weeks: 2 },
    { name: 'Atomic Design & Content Modeling', roles: ['ux', 'frontend'], weeks: 3 },
    { name: 'Platform & API Engineering', roles: ['dev'], weeks: isLegacy ? 8 : 5 },
    ...(isLegacy
      ? [{ name: 'Legacy Bridge & SEO Redirect Parity', roles: ['migration', 'ba'], weeks: 4 }]
      : []),
    { name: 'QA, Accessibility & Launch Gate', roles: ['qa', 'growth'], weeks: 2 },
  ];

  console.log(
    JSON.stringify(
      {
        ok: true,
        targetDir: targetRel,
        fileCount: files.length,
        platformGuess,
        complexityTier,
        estimatedWorkstreams,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exitCode = 1;
});
