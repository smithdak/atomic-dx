#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_TOKENS = {
  systemName: "atomic-dx-commerce-ui",
  semanticTokens: {
    "--bg-canvas": "#f8fafc",
    "--bg-surface": "#ffffff",
    "--fg-primary": "#0f172a",
    "--fg-muted": "#475569",
    "--accent-action": "#0369a1",
    "--border-subtle": "#cbd5e1",
    "--focus-ring": "#0284c7"
  },
  contrastPairs: [
    { fg: "--fg-primary", bg: "--bg-surface", ratio: 17.85 },
    { fg: "--fg-muted", bg: "--bg-surface", ratio: 7.58 },
    { fg: "--bg-surface", bg: "--accent-action", ratio: 5.93 }
  ],
  tabularNumsOnPricing: true,
  reducedMotionGuarded: true,
  rawHexInOrganisms: 0,
  bannedSlopPatterns: 0,
  cssGzipKb: 18.4
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let data = SAMPLE_TOKENS;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    data = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const tokenCount = Object.keys(data.semanticTokens ?? {}).length;
  const wcagAaPass =
    Array.isArray(data.contrastPairs) &&
    data.contrastPairs.length > 0 &&
    data.contrastPairs.every((p) => Number(p.ratio) >= 4.5);
  const motionGuarded = Boolean(data.reducedMotionGuarded);
  const antiSlopPassed =
    Boolean(data.tabularNumsOnPricing) &&
    Number(data.rawHexInOrganisms ?? 1) === 0 &&
    Number(data.bannedSlopPatterns ?? 1) === 0 &&
    Number(data.cssGzipKb ?? 999) <= 28;

  const ok = tokenCount >= 6 && wcagAaPass && motionGuarded && antiSlopPassed;

  console.log(
    JSON.stringify(
      {
        ok,
        tokenCount,
        wcagAaPass,
        motionGuarded,
        antiSlopPassed,
        cssGzipKb: data.cssGzipKb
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
