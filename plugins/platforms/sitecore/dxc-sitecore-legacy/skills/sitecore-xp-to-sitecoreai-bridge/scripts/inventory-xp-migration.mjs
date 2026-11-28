#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "bin", "obj"]);

function parseArgs(argv) {
  let fixture = ".";
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      fixture = argv[i + 1];
      i += 1;
    }
  }
  return { fixture };
}

async function walkFiles(dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const { fixture } = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), fixture);
  await fs.access(targetDir);

  const files = await walkFiles(targetDir);
  const detectedLegacyPatterns = [];

  let hasMvc = false;
  let hasLayoutService = false;
  let hasLegacyJss = false;
  let hasUnicornOrTds = false;

  for (const file of files) {
    const base = path.basename(file);
    const ext = path.extname(file).toLowerCase();
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");

    if (ext === ".scproj" || /unicorn/i.test(base)) {
      hasUnicornOrTds = true;
      detectedLegacyPatterns.push({ kind: "serialization", source: rel, legacyTarget: base });
    }

    if (ext === ".csproj" || base === "packages.config") {
      const xml = await fs.readFile(file, "utf8");
      if (/Sitecore\.Mvc/i.test(xml)) {
        hasMvc = true;
        detectedLegacyPatterns.push({ kind: "rendering", source: rel, legacyTarget: "Sitecore.Mvc" });
      }
      if (/Sitecore\.LayoutService/i.test(xml)) {
        hasLayoutService = true;
        detectedLegacyPatterns.push({ kind: "layout-api", source: rel, legacyTarget: "Sitecore.LayoutService" });
      }
      if (/Unicorn|HedgehogDevelopment/i.test(xml)) {
        hasUnicornOrTds = true;
        detectedLegacyPatterns.push({ kind: "serialization", source: rel, legacyTarget: "Unicorn/TDS" });
      }
    }

    if (base === "package.json") {
      const pkg = JSON.parse(await fs.readFile(file, "utf8"));
      const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
      for (const [dep, ver] of Object.entries(allDeps)) {
        if (dep.startsWith("@sitecore-jss/")) {
          hasLegacyJss = true;
          detectedLegacyPatterns.push({
            kind: "headless-sdk",
            source: rel,
            legacyTarget: `${dep}@${ver}`
          });
        }
      }
    }
  }

  const migrationWaves = [
    {
      wave: 1,
      name: "Serialization & Content Schema",
      sourceArtifacts: hasUnicornOrTds ? ["Unicorn YAML", "TDS .scproj"] : ["XP Templates & Layout Definitions"],
      targetArtifacts: ["Sitecore CLI Serialization (SCS) *.module.json", "XM Cloud / SitecoreAI Items"]
    },
    {
      wave: 2,
      name: "Layout API & Headless SDK Cutover",
      sourceArtifacts: [
        ...(hasMvc ? ["Sitecore.Mvc Controllers & Razor Views"] : []),
        ...(hasLayoutService ? ["Sitecore.LayoutService"] : []),
        ...(hasLegacyJss ? ["@sitecore-jss/sitecore-jss-nextjs"] : [])
      ],
      targetArtifacts: [
        "@sitecore-content-sdk/nextjs 1.x+",
        "Next.js App Router Server Components",
        "Experience Edge (SITECORE_EDGE_CONTEXT_ID)"
      ]
    },
    {
      wave: 3,
      name: "Cutover Verification",
      sourceArtifacts: ["Legacy XP Host & Configs"],
      targetArtifacts: ["dxc-sitecore check-content-sdk.mjs verification"]
    }
  ];

  const result = {
    ok: detectedLegacyPatterns.length > 0,
    platform: "sitecore",
    generation: "bridge",
    fixture,
    sourceGeneration: "legacy",
    targetGeneration: "modern",
    targetSdk: "@sitecore-content-sdk/nextjs",
    detectedLegacyPatterns,
    migrationWaves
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
