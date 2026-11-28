#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_STOREFRONT = {
  appName: 'multi-brand-edge-storefront',
  framework: 'nextjs-app-router',
  pprEnabled: true,
  isrEnabled: true,
  brands: ['apex-industrial', 'nordic-home'],
  caching: {
    cacheTagRevalidation: true,
    hmacWebhookVerified: true,
    tenantScopedKeys: true,
  },
  cartEdgeState: {
    signedCookie: true,
    suspenseBoundaryIsolated: true,
  },
  budgets: {
    lcpBudgetMs: 920,
    inpBudgetMs: 120,
    ttfbBudgetMs: 110,
    firstLoadJsKb: 128,
    clsMax: 0.03,
  },
};

function printHelp() {
  console.log(`Usage: check-storefront-budget.mjs [--file <path>] [--sample] [--help]

Validate storefront Web Vitals and JS budget JSON.
Fails if lcpMs > 2500, inpMs > 200, cls > 0.1, or firstLoadJsKb > 200,
or if PPR/caching/edge-cart flags fail when present.`);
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

function pickNumber(...candidates) {
  for (const c of candidates) {
    if (c !== undefined && c !== null && c !== '') {
      const n = Number(c);
      return n;
    }
  }
  return NaN;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const fileFlag = getFlagValue(args, '--file');
  if (fileFlag.present && !fileFlag.value) {
    console.error(JSON.stringify({ ok: false, error: '--file requires a path argument' }, null, 2));
    process.exitCode = 1;
    return;
  }

  let cfg = SAMPLE_STOREFRONT;
  if (fileFlag.present && !args.includes('--sample')) {
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          pprEnabled: false,
          cacheTagRevalidation: false,
          lcpBudgetMs: null,
          edgeSafe: false,
          errors: ['Storefront metrics JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const lcpMs = pickNumber(cfg.lcpMs, cfg.budgets?.lcpMs, cfg.budgets?.lcpBudgetMs);
  const inpMs = pickNumber(cfg.inpMs, cfg.budgets?.inpMs, cfg.budgets?.inpBudgetMs);
  const cls = pickNumber(cfg.cls, cfg.budgets?.cls, cfg.budgets?.clsMax);
  const firstLoadJsKb = pickNumber(cfg.firstLoadJsKb, cfg.budgets?.firstLoadJsKb);

  if (!Number.isFinite(lcpMs) || lcpMs < 0 || lcpMs > 2500) {
    errors.push(`lcpMs must be <= 2500 (got ${Number.isFinite(lcpMs) ? lcpMs : 'missing'})`);
  }
  if (!Number.isFinite(inpMs) || inpMs < 0 || inpMs > 200) {
    errors.push(`inpMs must be <= 200 (got ${Number.isFinite(inpMs) ? inpMs : 'missing'})`);
  }
  if (!Number.isFinite(cls) || cls < 0 || cls > 0.1) {
    errors.push(`cls must be <= 0.1 (got ${Number.isFinite(cls) ? cls : 'missing'})`);
  }
  if (!Number.isFinite(firstLoadJsKb) || firstLoadJsKb < 0 || firstLoadJsKb > 200) {
    errors.push(`firstLoadJsKb must be <= 200 (got ${Number.isFinite(firstLoadJsKb) ? firstLoadJsKb : 'missing'})`);
  }

  const pprEnabled = cfg.pprEnabled === undefined ? true : cfg.pprEnabled === true;
  if (cfg.pprEnabled === false) {
    errors.push('pprEnabled must not be false');
  }

  const cacheTagRevalidation =
    cfg.caching === undefined
      ? true
      : Boolean(cfg.caching?.cacheTagRevalidation) &&
        Boolean(cfg.caching?.hmacWebhookVerified) &&
        Boolean(cfg.caching?.tenantScopedKeys);
  if (cfg.caching !== undefined && !cacheTagRevalidation) {
    errors.push('caching requires cacheTagRevalidation, hmacWebhookVerified, and tenantScopedKeys');
  }

  const edgeSafe =
    cfg.cartEdgeState === undefined
      ? true
      : Boolean(cfg.cartEdgeState?.signedCookie) &&
        Boolean(cfg.cartEdgeState?.suspenseBoundaryIsolated);
  if (cfg.cartEdgeState !== undefined && !edgeSafe) {
    errors.push('cartEdgeState requires signedCookie and suspenseBoundaryIsolated');
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        pprEnabled,
        cacheTagRevalidation,
        lcpBudgetMs: Number.isFinite(lcpMs) ? lcpMs : null,
        lcpMs: Number.isFinite(lcpMs) ? lcpMs : null,
        inpMs: Number.isFinite(inpMs) ? inpMs : null,
        cls: Number.isFinite(cls) ? cls : null,
        firstLoadJsKb: Number.isFinite(firstLoadJsKb) ? firstLoadJsKb : null,
        edgeSafe,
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
