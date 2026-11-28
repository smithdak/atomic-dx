#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_REDIRECTS = [
  { source: "/products/valves/series-400", target: "/catalog/industrial-valves/series-400", status: 301 },
  { source: "/en-us/support/downloads.aspx", target: "/en-us/resources/technical-sheets", status: 301 },
  { source: "/promo/spring-2025", target: "/offers/seasonal", status: 301 },
  { source: "/de-de/kontakt.html", target: "/de-de/contact", status: 301 },
  { source: "/catalog/legacy-seals", target: "/catalog/seals-gaskets", status: 301 }
];

function parseCsvRedirects(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rows = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (i === 0 && lines[i].toLowerCase().startsWith("source,")) continue;
    const [source, target, statusStr] = lines[i].split(",").map((s) => s.trim());
    if (source && target) {
      rows.push({ source, target, status: Number(statusStr || 301) });
    }
  }
  return rows;
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let rules = SAMPLE_REDIRECTS;

  if (fileIdx !== -1 && args[fileIdx + 1]) {
    const abs = path.resolve(process.cwd(), args[fileIdx + 1]);
    const raw = await readFile(abs, "utf8");
    rules = abs.endsWith(".csv") ? parseCsvRedirects(raw) : JSON.parse(raw);
  }

  const targetBySource = new Map();
  let invalidStatusCount = 0;
  for (const r of rules) {
    if (Number(r.status ?? 301) !== 301) {
      invalidStatusCount += 1;
    }
    targetBySource.set(r.source, r.target);
  }

  let chainsFound = 0;
  let loopsFound = 0;

  for (const r of rules) {
    const visited = new Set([r.source]);
    let curr = r.target;
    let hops = 0;
    while (targetBySource.has(curr)) {
      hops += 1;
      if (visited.has(curr)) {
        loopsFound += 1;
        break;
      }
      visited.add(curr);
      curr = targetBySource.get(curr);
      if (hops > 10) {
        loopsFound += 1;
        break;
      }
    }
    if (hops > 0 && !visited.has(curr)) {
      chainsFound += 1;
    }
  }

  const checkedCount = rules.length;
  const ok = checkedCount > 0 && chainsFound === 0 && loopsFound === 0 && invalidStatusCount === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        checkedCount,
        chainsFound,
        loopsFound,
        invalidStatusCount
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
