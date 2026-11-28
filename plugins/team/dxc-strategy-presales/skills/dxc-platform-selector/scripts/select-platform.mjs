#!/usr/bin/env node
const CANDIDATES = [
  {
    id: 'sitecore-ai-ordercloud',
    label: 'SitecoreAI + OrderCloud',
    weights: { multiBrand: 95, commerce: 94, editorial: 90, tco: 72, stackFit: 92, migrationRisk: 84 },
  },
  {
    id: 'optimizely-cms13-commerce',
    label: 'Optimizely CMS 13 + Commerce',
    weights: { multiBrand: 88, commerce: 88, editorial: 95, tco: 78, stackFit: 90, migrationRisk: 82 },
  },
  {
    id: 'umbraco-17-commerce',
    label: 'Umbraco 17 LTS + Commerce',
    weights: { multiBrand: 78, commerce: 76, editorial: 82, tco: 96, stackFit: 88, migrationRisk: 80 },
  },
];

const CRITERIA = {
  multiBrand: 0.2,
  commerce: 0.2,
  editorial: 0.2,
  tco: 0.15,
  stackFit: 0.15,
  migrationRisk: 0.1,
};

function scoreCandidate(c) {
  let total = 0;
  for (const [k, w] of Object.entries(CRITERIA)) {
    total += (c.weights[k] ?? 0) * w;
  }
  return Number(total.toFixed(2));
}

function main() {
  const args = process.argv.slice(2);
  const legacyEol = args.includes('--legacy-eol');

  const rankedOptions = CANDIDATES.map((c) => ({
    id: c.id,
    label: c.label,
    weightedScore: scoreCandidate(c),
  })).sort((a, b) => b.weightedScore - a.weightedScore);

  console.log(
    JSON.stringify(
      {
        ok: true,
        recommendedPlatform: rankedOptions[0].id,
        rankedOptions,
        legacyRemediationNeeded: legacyEol,
      },
      null,
      2
    )
  );
}

main();
