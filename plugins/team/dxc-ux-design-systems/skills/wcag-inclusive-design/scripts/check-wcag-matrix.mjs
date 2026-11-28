#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_WCAG_CHECKS = [
  { id: '1.4.3', name: 'Contrast (Minimum) >= 4.5:1', type: 'normal-text', contrastRatio: 4.7, passed: true },
  { id: '1.4.11', name: 'Non-text Contrast >= 3:1', type: 'ui', contrastRatio: 3.4, passed: true },
  { id: '2.1.1', name: 'Full Keyboard Operability', passed: true },
  { id: '2.4.11', name: 'Focus Not Obscured (Minimum)', passed: true },
  { id: '2.5.8', name: 'Target Size >= 24x24 CSS px', targetSizePx: 44, passed: true },
  { id: '4.1.3', name: 'Status Messages via aria-live', passed: true },
];

function printHelp() {
  console.log(`Usage: check-wcag-matrix.mjs [--file <path>] [--sample] [--help]

Validate WCAG 2.2 AA accessibility matrix JSON ({ criteria: [...] } or array).
Fails if any criterion has passed !== true, contrast < 4.5 (normal text) or < 3.0 (UI),
or interactive target size < 24 CSS px.`);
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

function isUiCriterion(c) {
  const kind = String(c.category ?? c.type ?? c.kind ?? '').trim().toLowerCase();
  const id = String(c.id ?? '').trim();
  return kind === 'ui' || kind === 'non-text' || kind === 'large-text' || c.isUiComponent === true || c.largeText === true || id.startsWith('1.4.11');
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

  let data = { wcagVersion: '2.2', targetLevel: 'AA', criteria: SAMPLE_WCAG_CHECKS };
  let criteria = SAMPLE_WCAG_CHECKS;

  if (fileFlag.present && !args.includes('--sample')) {
    const raw = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
    if (Array.isArray(raw)) {
      data = { wcagVersion: '2.2', targetLevel: 'AA', criteria: raw };
      criteria = raw;
    } else if (raw && typeof raw === 'object' && Array.isArray(raw.criteria)) {
      data = raw;
      criteria = raw.criteria;
    } else {
      console.log(
        JSON.stringify(
          {
            ok: false,
            wcagVersion: '2.2',
            targetLevel: 'AA',
            criteriaChecked: 0,
            passedCount: 0,
            errors: ['WCAG matrix JSON must be an array or an object with a criteria array'],
          },
          null,
          2
        )
      );
      process.exitCode = 1;
      return;
    }
  }

  const errors = [];
  if (criteria.length === 0) {
    errors.push('WCAG criteria list must not be empty');
  }

  let passedCount = 0;
  criteria.forEach((c, index) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) {
      errors.push(`criteria[${index}] must be an object`);
      return;
    }

    const label = c.id ?? c.name ?? `criteria[${index}]`;
    let criterionOk = true;

    if (c.passed !== true) {
      criterionOk = false;
      errors.push(`${label}: passed !== true`);
    }

    const rawContrast = c.contrastRatio ?? c.contrast;
    if (rawContrast !== undefined) {
      const ratio = Number(rawContrast);
      const minRatio = isUiCriterion(c) ? 3.0 : 4.5;
      if (!Number.isFinite(ratio) || ratio < minRatio) {
        criterionOk = false;
        errors.push(`${label}: contrast ${rawContrast} < ${minRatio}`);
      }
    }

    if (c.textContrastRatio !== undefined || c.normalTextContrast !== undefined) {
      const ratio = Number(c.textContrastRatio ?? c.normalTextContrast);
      if (!Number.isFinite(ratio) || ratio < 4.5) {
        criterionOk = false;
        errors.push(`${label}: normal text contrast ${ratio} < 4.5`);
      }
    }

    if (c.uiContrastRatio !== undefined || c.nonTextContrast !== undefined) {
      const ratio = Number(c.uiContrastRatio ?? c.nonTextContrast);
      if (!Number.isFinite(ratio) || ratio < 3.0) {
        criterionOk = false;
        errors.push(`${label}: UI contrast ${ratio} < 3.0`);
      }
    }

    const targetSize = c.targetSizePx ?? c.targetSize ?? c.minTargetSizePx;
    if (targetSize !== undefined) {
      if (typeof targetSize === 'object' && targetSize !== null) {
        const w = Number(targetSize.width ?? targetSize.w);
        const h = Number(targetSize.height ?? targetSize.h);
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 24 || h < 24) {
          criterionOk = false;
          errors.push(`${label}: target size ${w}x${h} < 24x24 CSS px`);
        }
      } else {
        const px = Number(targetSize);
        if (!Number.isFinite(px) || px < 24) {
          criterionOk = false;
          errors.push(`${label}: target size ${targetSize} < 24 CSS px`);
        }
      }
    }

    if (criterionOk) passedCount += 1;
  });

  const ok = errors.length === 0 && criteria.length > 0 && passedCount === criteria.length;
  console.log(
    JSON.stringify(
      {
        ok,
        wcagVersion: data.wcagVersion ?? '2.2',
        targetLevel: data.targetLevel ?? 'AA',
        criteriaChecked: criteria.length,
        passedCount,
        failedCount: criteria.length - passedCount,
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
