#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

async function main() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--story');
  const rel = idx !== -1 && args[idx + 1]
    ? args[idx + 1]
    : './plugins/team/dxc-ba-delivery/skills/dxc-story-ac-craft/assets/sample-story.json';

  const story = JSON.parse(await readFile(path.resolve(process.cwd(), rel), 'utf8'));
  const scenarios = Array.isArray(story.scenarios) ? story.scenarios : [];
  const allGherkinComplete =
    scenarios.length >= 2 &&
    scenarios.every(
      (s) =>
        typeof s.given === 'string' &&
        s.given.trim().length > 0 &&
        typeof s.when === 'string' &&
        s.when.trim().length > 0 &&
        typeof s.then === 'string' &&
        s.then.trim().length > 0
    );

  const hasNfrBounds = Boolean(
    story.nfrBounds && story.nfrBounds.wcagLevel && story.nfrBounds.lcpContributionMs
  );
  const investReady =
    Boolean(story.storyId) &&
    Boolean(story.atomicEntityRef) &&
    typeof story.storyPoints === 'number' &&
    story.storyPoints <= 8 &&
    allGherkinComplete;

  const ok = investReady && hasNfrBounds;
  console.log(
    JSON.stringify(
      {
        ok,
        storyId: story.storyId ?? null,
        scenarioCount: scenarios.length,
        hasNfrBounds,
        investReady,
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
