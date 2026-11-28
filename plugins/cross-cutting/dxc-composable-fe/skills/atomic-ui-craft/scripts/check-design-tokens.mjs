#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_TOKENS = {
  systemName: 'atomic-dx-commerce-ui',
  semanticTokens: {
    '--bg-canvas': '#f8fafc',
    '--bg-surface': '#ffffff',
    '--fg-primary': '#0f172a',
    '--fg-muted': '#475569',
    '--accent-action': '#0369a1',
    '--border-subtle': '#cbd5e1',
    '--focus-ring': '#0284c7',
  },
  spacingScale: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem',
  },
  typographyScale: {
    display: { fontSize: '2.25rem', lineHeight: 1.15, fontWeight: 700 },
    heading: { fontSize: '1.5rem', lineHeight: 1.25, fontWeight: 600 },
    body: { fontSize: '1rem', lineHeight: 1.5, fontWeight: 400 },
    mono: { fontSize: '0.875rem', lineHeight: 1.4, fontWeight: 500 },
  },
  contrastPairs: [
    { fg: '--fg-primary', bg: '--bg-surface', ratio: 17.85 },
    { fg: '--fg-muted', bg: '--bg-surface', ratio: 7.58 },
    { fg: '--bg-surface', bg: '--accent-action', ratio: 5.93 },
  ],
  tabularNumsOnPricing: true,
  reducedMotionGuarded: true,
  rawHexInOrganisms: 0,
  bannedSlopPatterns: 0,
  cssGzipKb: 18.4,
};

function printHelp() {
  console.log(`Usage: check-design-tokens.mjs [--file <path>] [--sample] [--help]

Validate semantic design tokens JSON for color, spacing, and typography scales,
WCAG AA contrast pairs (>= 4.5:1), reduced-motion guards, and anti-slop budgets.`);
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

function hasNonEmptyCollection(val) {
  if (Array.isArray(val)) return val.length > 0;
  if (val && typeof val === 'object') return Object.keys(val).length > 0;
  return false;
}

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let raw = m[1];
  if (raw.length === 3) {
    raw = raw.split('').map((ch) => ch + ch).join('');
  }
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function computeContrastRatio(fgHex, bgHex) {
  const fg = parseHexRgb(fgHex);
  const bg = parseHexRgb(bgHex);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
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

  let data = SAMPLE_TOKENS;
  if (fileFlag.present && !args.includes('--sample')) {
    data = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          tokenCount: 0,
          wcagAaPass: false,
          motionGuarded: false,
          antiSlopPassed: false,
          errors: ['Design tokens JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const colorTokens = data.semanticTokens ?? data.colorTokens ?? data.colors ?? data.scales?.color ?? {};
  const tokenCount = typeof colorTokens === 'object' && !Array.isArray(colorTokens) ? Object.keys(colorTokens).length : 0;
  const hasColorScale = tokenCount >= 6 || hasNonEmptyCollection(data.colorScale ?? data.scales?.color);
  if (!hasColorScale) {
    errors.push('Missing semantic color tokens (expected semanticTokens with >= 6 tokens or colorScale)');
  }

  const hasSpacingScale = hasNonEmptyCollection(data.spacingScale ?? data.spacing ?? data.scales?.spacing);
  if (!hasSpacingScale) {
    errors.push('Missing spacing scale (spacingScale / spacing / scales.spacing)');
  }

  const hasTypographyScale = hasNonEmptyCollection(data.typographyScale ?? data.typography ?? data.scales?.typography);
  if (!hasTypographyScale) {
    errors.push('Missing typography scale (typographyScale / typography / scales.typography)');
  }

  const pairs = Array.isArray(data.contrastPairs) ? data.contrastPairs : [];
  let wcagAaPass = pairs.length > 0;
  if (pairs.length === 0) {
    errors.push('Missing contrastPairs array');
  } else {
    pairs.forEach((p, idx) => {
      let ratio = p?.ratio !== undefined ? Number(p.ratio) : null;
      if (ratio === null && p?.fg && p?.bg) {
        const fgVal = colorTokens[p.fg] ?? p.fg;
        const bgVal = colorTokens[p.bg] ?? p.bg;
        ratio = computeContrastRatio(fgVal, bgVal);
      }
      if (ratio === null || !Number.isFinite(ratio) || ratio < 4.5) {
        wcagAaPass = false;
        errors.push(`contrastPairs[${idx}] (${p?.fg ?? '?'} on ${p?.bg ?? '?'}) ratio ${ratio ?? 'invalid'} < 4.5`);
      }
    });
  }

  const motionGuarded = data.reducedMotionGuarded === true;
  if (!motionGuarded) {
    errors.push('reducedMotionGuarded must be true');
  }

  const cssGzipKb = Number(data.cssGzipKb ?? 999);
  const antiSlopPassed =
    data.tabularNumsOnPricing === true &&
    Number(data.rawHexInOrganisms ?? 1) === 0 &&
    Number(data.bannedSlopPatterns ?? 1) === 0 &&
    Number.isFinite(cssGzipKb) &&
    cssGzipKb <= 28;
  if (!antiSlopPassed) {
    errors.push('Failed anti-slop rules (tabularNumsOnPricing, rawHexInOrganisms===0, bannedSlopPatterns===0, cssGzipKb<=28)');
  }

  const ok = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok,
        tokenCount,
        hasColorScale,
        hasSpacingScale,
        hasTypographyScale,
        wcagAaPass,
        motionGuarded,
        antiSlopPassed,
        cssGzipKb: Number.isFinite(cssGzipKb) ? cssGzipKb : null,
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
