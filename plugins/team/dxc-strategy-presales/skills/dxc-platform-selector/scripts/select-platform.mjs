#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_CRITERIA = {
  multiBrand: 0.2,
  commerce: 0.2,
  editorial: 0.2,
  tco: 0.15,
  stackFit: 0.15,
  migrationRisk: 0.1,
};

const DEFAULT_CANDIDATES = [
  {
    id: 'sitecore-ai-ordercloud',
    label: 'SitecoreAI + OrderCloud',
    isLegacy: false,
    scores: { multiBrand: 95, commerce: 94, editorial: 90, tco: 72, stackFit: 92, migrationRisk: 84 },
  },
  {
    id: 'optimizely-cms13-commerce',
    label: 'Optimizely CMS 13 + Commerce',
    isLegacy: false,
    scores: { multiBrand: 88, commerce: 88, editorial: 95, tco: 78, stackFit: 90, migrationRisk: 82 },
  },
  {
    id: 'umbraco-17-commerce',
    label: 'Umbraco 17 LTS + Commerce',
    isLegacy: false,
    scores: { multiBrand: 78, commerce: 76, editorial: 82, tco: 96, stackFit: 88, migrationRisk: 80 },
  },
  {
    id: 'sitecore-xp-legacy',
    label: 'Sitecore XP (Legacy)',
    isLegacy: true,
    scores: { multiBrand: 65, commerce: 58, editorial: 64, tco: 42, stackFit: 48, migrationRisk: 35 },
  },
  {
    id: 'optimizely-cms12-legacy',
    label: 'Optimizely CMS 12 (Legacy)',
    isLegacy: true,
    scores: { multiBrand: 62, commerce: 60, editorial: 70, tco: 52, stackFit: 58, migrationRisk: 45 },
  },
  {
    id: 'umbraco-13-legacy',
    label: 'Umbraco 13 (Legacy)',
    isLegacy: true,
    scores: { multiBrand: 54, commerce: 50, editorial: 62, tco: 68, stackFit: 60, migrationRisk: 48 },
  },
];

function printHelp() {
  console.log(`Usage: select-platform.mjs [--file <path>] [--legacy-eol] [--sample] [--help]

Evaluate weighted platform fit across SitecoreAI/XP, Optimizely CMS 13/Legacy,
and Umbraco 17/Legacy from a scorecard JSON file.`);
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

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function scoreCandidate(scores, criteria) {
  let total = 0;
  let weightSum = 0;
  for (const [k, w] of Object.entries(criteria)) {
    total += scores[k] * w;
    weightSum += w;
  }
  return weightSum > 0 ? Number((total / weightSum).toFixed(2)) : 0;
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

  const legacyEolFlag = args.includes('--legacy-eol');
  let criteria = DEFAULT_CRITERIA;
  let candidates = DEFAULT_CANDIDATES;
  let currentPlatform = '';
  let fileLegacyEol = false;

  if (fileFlag.present && !args.includes('--sample')) {
    const input = JSON.parse(await readFile(path.resolve(process.cwd(), fileFlag.value), 'utf8'));
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            recommendedPlatform: null,
            rankedOptions: [],
            legacyRemediationNeeded: legacyEolFlag,
            errors: ['Platform scorecard JSON must be an object'],
          },
          null,
          2
        )
      );
      process.exitCode = 1;
      return;
    }

    const errors = [];
    const rawCriteria = input.criteriaWeights ?? input.weights ?? input.criteria;
    if (!rawCriteria || typeof rawCriteria !== 'object' || Array.isArray(rawCriteria) || Object.keys(rawCriteria).length === 0) {
      errors.push('Missing or empty criteriaWeights/weights object');
    } else {
      for (const [key, val] of Object.entries(rawCriteria)) {
        if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
          errors.push(`Criterion weight '${key}' must be a positive number`);
        }
      }
      criteria = rawCriteria;
    }

    let rawCandidates = null;
    if (Array.isArray(input.candidates)) {
      rawCandidates = input.candidates;
    } else if (input.platformScores && typeof input.platformScores === 'object' && !Array.isArray(input.platformScores)) {
      rawCandidates = Object.entries(input.platformScores).map(([id, scores]) => ({
        id,
        label: id,
        scores,
      }));
    }

    if (!Array.isArray(rawCandidates) || rawCandidates.length === 0) {
      errors.push('Missing or empty candidates array (or platformScores map)');
    } else if (errors.length === 0) {
      const criterionKeys = Object.keys(criteria);
      candidates = rawCandidates.map((c, idx) => {
        if (!c || typeof c !== 'object' || Array.isArray(c)) {
          errors.push(`candidates[${idx}] must be an object`);
          return null;
        }
        const id = c.id ?? c.platform;
        const label = c.label ?? c.name ?? id;
        const scores = c.scores ?? c.weights;
        if (!isNonEmptyString(id) || !isNonEmptyString(label)) {
          errors.push(`candidates[${idx}] missing id or label`);
          return null;
        }
        if (!scores || typeof scores !== 'object' || Array.isArray(scores)) {
          errors.push(`candidates[${idx}] (${id}) missing scores object`);
          return null;
        }
        for (const k of criterionKeys) {
          const score = scores[k];
          if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) {
            errors.push(`candidates[${idx}] (${id}) invalid or missing score for '${k}' (expected 0..100)`);
          }
        }
        return {
          id,
          label,
          isLegacy: Boolean(c.isLegacy) || /legacy|xp|cms1[12]|umbraco-?(?:8|10|13)/i.test(String(id)),
          scores,
        };
      }).filter(Boolean);
    }

    if (errors.length > 0) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            recommendedPlatform: null,
            rankedOptions: [],
            legacyRemediationNeeded: legacyEolFlag,
            errors,
          },
          null,
          2
        )
      );
      process.exitCode = 1;
      return;
    }

    currentPlatform = String(input.currentPlatform ?? '');
    fileLegacyEol = Boolean(input.legacyEol);
  }

  const rankedOptions = candidates
    .map((c) => ({
      id: c.id,
      label: c.label,
      isLegacy: Boolean(c.isLegacy),
      weightedScore: scoreCandidate(c.scores, criteria),
    }))
    .sort((a, b) => b.weightedScore - a.weightedScore);

  const totalWeight = Number(
    Object.values(criteria)
      .reduce((acc, v) => acc + v, 0)
      .toFixed(4)
  );
  const legacyRemediationNeeded =
    legacyEolFlag ||
    fileLegacyEol ||
    Boolean(rankedOptions[0]?.isLegacy) ||
    /legacy|xp|cms\s*1[12]|umbraco\s*(?:8|10|13)/i.test(currentPlatform);

  console.log(
    JSON.stringify(
      {
        ok: true,
        recommendedPlatform: rankedOptions[0].id,
        rankedOptions,
        legacyRemediationNeeded,
        totalWeight,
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
