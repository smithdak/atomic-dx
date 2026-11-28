#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const EDGE_CASE_RE =
  /\b(?:error|fail(?:ed|ure)?|fallback|missing|empty|null|invalid|timeout|retry|offline|auth(?:enticated|orized)?|unauth(?:orized)?|forbidden|permission|locale|i18n|rtl|boundary|edge|404|401|403|500)\b/i;

function printHelp() {
  console.log(`Usage: check-story-ac.mjs [--file <path> | --story <path>] [--sample] [--help]

Validate user story JSON for INVEST readiness, Gherkin Given/When/Then scenarios,
edge-case coverage (error/fallback/auth/locale/missing), and NFR bounds.`);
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

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const fileFlag = getFlagValue(args, '--file');
  const storyFlag = getFlagValue(args, '--story');
  if ((fileFlag.present && !fileFlag.value) || (storyFlag.present && !storyFlag.value)) {
    console.error(JSON.stringify({ ok: false, error: 'Missing path argument for --file / --story' }, null, 2));
    process.exitCode = 1;
    return;
  }

  const rel =
    !args.includes('--sample') && (fileFlag.value || storyFlag.value)
      ? fileFlag.value || storyFlag.value
      : './plugins/team/dxc-ba-delivery/skills/dxc-story-ac-craft/assets/sample-story.json';

  const story = JSON.parse(await readFile(path.resolve(process.cwd(), rel), 'utf8'));
  const errors = [];

  if (!story || typeof story !== 'object' || Array.isArray(story)) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          storyId: null,
          scenarioCount: 0,
          hasNfrBounds: false,
          investReady: false,
          errors: ['Story JSON must be an object'],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const hasTitle = isNonEmptyString(story.title);
  if (!hasTitle) errors.push('Missing or empty story title');
  if (!isNonEmptyString(story.storyId)) errors.push('Missing storyId');
  if (!isNonEmptyString(story.atomicEntityRef)) errors.push('Missing atomicEntityRef');
  if (typeof story.storyPoints !== 'number' || !Number.isFinite(story.storyPoints) || story.storyPoints <= 0 || story.storyPoints > 8) {
    errors.push('storyPoints must be a number between 1 and 8');
  }

  const scenarios = Array.isArray(story.scenarios) ? story.scenarios : [];
  if (scenarios.length < 2) {
    errors.push('scenarios must contain at least 2 Gherkin scenarios');
  }

  let allGherkinComplete = scenarios.length >= 2;
  scenarios.forEach((s, index) => {
    if (!s || typeof s !== 'object') {
      allGherkinComplete = false;
      errors.push(`scenarios[${index}] must be an object`);
      return;
    }
    const missing = ['given', 'when', 'then'].filter((k) => !isNonEmptyString(s[k]));
    if (missing.length > 0) {
      allGherkinComplete = false;
      errors.push(`scenarios[${index}] missing Gherkin clauses: ${missing.join(', ')}`);
    }
  });

  const hasEdgeCaseInScenarios = scenarios.some((s) => {
    if (!s || typeof s !== 'object') return false;
    const text = [s.name, s.type, s.category, s.given, s.when, s.then, ...(Array.isArray(s.tags) ? s.tags : [])]
      .filter(Boolean)
      .join(' ');
    return EDGE_CASE_RE.test(text);
  });
  const hasEdgeCaseList = Array.isArray(story.edgeCases) && story.edgeCases.length > 0;
  const hasEdgeCaseCoverage = hasEdgeCaseInScenarios || hasEdgeCaseList;
  if (!hasEdgeCaseCoverage) {
    errors.push('Story lacks edge-case coverage (error, fallback, auth, locale, or missing-state scenario)');
  }

  const hasNfrBounds = Boolean(
    story.nfrBounds &&
      isNonEmptyString(story.nfrBounds.wcagLevel) &&
      typeof story.nfrBounds.lcpContributionMs === 'number' &&
      story.nfrBounds.lcpContributionMs > 0
  );
  if (!hasNfrBounds) {
    errors.push('Missing nfrBounds (wcagLevel and positive lcpContributionMs)');
  }

  const investReady =
    hasTitle &&
    isNonEmptyString(story.storyId) &&
    isNonEmptyString(story.atomicEntityRef) &&
    typeof story.storyPoints === 'number' &&
    story.storyPoints > 0 &&
    story.storyPoints <= 8 &&
    allGherkinComplete &&
    hasEdgeCaseCoverage;

  const ok = errors.length === 0 && investReady && hasNfrBounds;
  console.log(
    JSON.stringify(
      {
        ok,
        storyId: story.storyId ?? null,
        titlePresent: hasTitle,
        scenarioCount: scenarios.length,
        hasEdgeCaseCoverage,
        hasNfrBounds,
        investReady,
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
