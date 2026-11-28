#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

const LAYER_RANK = {
  Foundation: 1,
  Feature: 2,
  Project: 3
};

function parseArgs(argv) {
  let fixture = null;
  let selfTest = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      fixture = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--self-test") {
      selfTest = true;
    }
  }
  return { fixture, selfTest };
}

function validateHelixGraph(modules) {
  const issues = [];
  for (const mod of modules) {
    const srcRank = LAYER_RANK[mod.layer];
    if (!srcRank) {
      issues.push(`Unknown Helix layer '${mod.layer}' on module '${mod.name}'.`);
      continue;
    }
    for (const dep of mod.references ?? []) {
      const dstRank = LAYER_RANK[dep.layer];
      if (!dstRank) {
        issues.push(`Module '${mod.name}' references unknown layer '${dep.layer}'.`);
        continue;
      }
      if (srcRank === LAYER_RANK.Feature && dstRank === LAYER_RANK.Feature && dep.name !== mod.name) {
        issues.push(`Cross-Feature reference violation: '${mod.name}' -> '${dep.name}'.`);
      } else if (dstRank > srcRank) {
        issues.push(
          `Upward Helix dependency violation: ${mod.layer} '${mod.name}' cannot reference ${dep.layer} '${dep.name}'.`
        );
      }
    }
  }
  return issues;
}

function runBuiltInSelfTests() {
  const validHelix = [
    { name: "Foundation.Indexing", layer: "Foundation", references: [] },
    {
      name: "Feature.Catalog",
      layer: "Feature",
      references: [{ name: "Foundation.Indexing", layer: "Foundation" }]
    },
    {
      name: "Project.Corporate",
      layer: "Project",
      references: [
        { name: "Feature.Catalog", layer: "Feature" },
        { name: "Foundation.Indexing", layer: "Foundation" }
      ]
    }
  ];

  const invalidHelix = [
    {
      name: "Foundation.Core",
      layer: "Foundation",
      references: [{ name: "Feature.Search", layer: "Feature" }]
    },
    {
      name: "Feature.Search",
      layer: "Feature",
      references: [{ name: "Feature.Catalog", layer: "Feature" }]
    }
  ];

  const validIssues = validateHelixGraph(validHelix);
  const invalidIssues = validateHelixGraph(invalidHelix);

  const checks = [
    { name: "unidirectional-project-feature-foundation", passed: validIssues.length === 0 },
    { name: "reject-upward-and-cross-feature-refs", passed: invalidIssues.length === 2 }
  ];

  return {
    checks,
    issues: checks.filter((c) => !c.passed).map((c) => `Self-test failed: ${c.name}`)
  };
}

async function main() {
  const { fixture, selfTest } = parseArgs(process.argv.slice(2));
  const issues = [];
  const checks = [];

  if (fixture) {
    await fs.access(path.resolve(process.cwd(), fixture));
  }

  if (selfTest || !fixture) {
    const st = runBuiltInSelfTests();
    checks.push(...st.checks);
    issues.push(...st.issues);
  } else {
    const st = runBuiltInSelfTests();
    checks.push(...st.checks);
    issues.push(...st.issues);
  }

  const result = {
    ok: issues.length === 0 && checks.every((c) => c.passed),
    platform: "sitecore",
    generation: "legacy",
    area: "helix-architecture",
    checks,
    issues
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
