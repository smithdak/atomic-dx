#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_STOREFRONT = {
  appName: "multi-brand-edge-storefront",
  framework: "nextjs-app-router",
  pprEnabled: true,
  isrEnabled: true,
  brands: ["apex-industrial", "nordic-home"],
  caching: {
    cacheTagRevalidation: true,
    hmacWebhookVerified: true,
    tenantScopedKeys: true
  },
  cartEdgeState: {
    signedCookie: true,
    suspenseBoundaryIsolated: true
  },
  budgets: {
    lcpBudgetMs: 920,
    ttfbBudgetMs: 110,
    firstLoadJsKb: 128,
    clsMax: 0.03
  }
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_STOREFRONT;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const pprEnabled = Boolean(cfg.pprEnabled);
  const cacheTagRevalidation =
    Boolean(cfg?.caching?.cacheTagRevalidation) &&
    Boolean(cfg?.caching?.hmacWebhookVerified) &&
    Boolean(cfg?.caching?.tenantScopedKeys);
  const lcpBudgetMs = Number(cfg?.budgets?.lcpBudgetMs ?? 9999);
  const firstLoadJsKb = Number(cfg?.budgets?.firstLoadJsKb ?? 9999);
  const edgeSafe =
    Boolean(cfg?.cartEdgeState?.signedCookie) &&
    Boolean(cfg?.cartEdgeState?.suspenseBoundaryIsolated);

  const ok =
    pprEnabled &&
    cacheTagRevalidation &&
    edgeSafe &&
    lcpBudgetMs <= 1000 &&
    firstLoadJsKb <= 140;

  console.log(
    JSON.stringify(
      {
        ok,
        pprEnabled,
        cacheTagRevalidation,
        lcpBudgetMs,
        firstLoadJsKb,
        edgeSafe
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
