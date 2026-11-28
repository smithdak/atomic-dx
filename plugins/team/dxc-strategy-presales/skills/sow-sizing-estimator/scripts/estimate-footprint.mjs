#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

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

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--dir');
  const targetRel =
    idx !== -1 && args[idx + 1]
      ? args[idx + 1]
      : './benchmarks/fixtures/sitecore-ai-content-sdk';

  const targetAbs = path.resolve(process.cwd(), targetRel);
  const files = await walkFiles(targetAbs);
  const relNames = files.map((f) => path.relative(targetAbs, f).replace(/\\/g, '/'));
  const combinedText = (
    await Promise.all(
      files.slice(0, 25).map((f) => readFile(f, 'utf8').catch(() => ''))
    )
  ).join('\n');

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
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
