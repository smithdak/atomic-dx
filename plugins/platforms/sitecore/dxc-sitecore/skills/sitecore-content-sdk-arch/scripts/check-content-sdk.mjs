#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "bin", "obj"]);

function parseArgs(argv) {
  let fixture = ".";
  let noFail = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      fixture = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--no-fail") {
      noFail = true;
    }
  }
  return { fixture, noFail };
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
  const { fixture, noFail } = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), fixture);

  let exists = true;
  try {
    await fs.access(targetDir);
  } catch {
    exists = false;
  }

  if (!exists) {
    const out = {
      ok: false,
      platform: "sitecore",
      generation: "modern",
      fixture,
      contentSdkFound: false,
      legacyJssFound: false,
      hasEdgeConfig: false,
      hasXmCloudBuild: false,
      multisiteConfigured: false,
      detectedPackages: [],
      issues: [`Fixture directory not found: ${fixture}`]
    };
    process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
    process.exitCode = noFail ? 0 : 1;
    return;
  }

  const files = await walkFiles(targetDir);
  const detectedPackages = new Set();
  const issues = [];

  let contentSdkFound = false;
  let legacyJssFound = false;
  let hasEdgeConfig = false;
  let hasXmCloudBuild = false;
  let multisiteConfigured = false;

  for (const file of files) {
    const base = path.basename(file);
    const ext = path.extname(file).toLowerCase();
    if (![".json", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".config", ".csproj"].includes(ext)) {
      continue;
    }

    const content = await fs.readFile(file, "utf8");

    if (base === "package.json") {
      try {
        const pkg = JSON.parse(content);
        const allDeps = {
          ...(pkg.dependencies ?? {}),
          ...(pkg.devDependencies ?? {})
        };
        for (const [depName, depVer] of Object.entries(allDeps)) {
          if (depName.startsWith("@sitecore-content-sdk/")) {
            contentSdkFound = true;
            detectedPackages.add(`${depName}@${depVer}`);
          }
          if (depName.startsWith("@sitecore-jss/")) {
            legacyJssFound = true;
            detectedPackages.add(`${depName}@${depVer}`);
            issues.push(`Legacy JSS package detected in package.json: ${depName}`);
          }
        }
      } catch (err) {
        issues.push(`Failed to parse ${path.relative(targetDir, file)}: ${err.message}`);
      }
    }

    if (base === "xmcloud.build.json") {
      hasXmCloudBuild = true;
    }

    if (base.startsWith("sitecore.config.")) {
      if (/@sitecore-content-sdk\/nextjs/.test(content)) {
        contentSdkFound = true;
      }
      if (/edge|SITECORE_EDGE_CONTEXT_ID|edgeUrl/i.test(content)) {
        hasEdgeConfig = true;
      }
      if (/multisite\s*:\s*\{[\s\S]*enabled\s*:\s*true/i.test(content)) {
        multisiteConfigured = true;
      }
    }

    if (/@sitecore-jss(?:\/[a-z0-9._-]+)?/i.test(content) && base !== "xmcloud.build.json") {
      legacyJssFound = true;
      if (!issues.some((i) => i.includes("@sitecore-jss"))) {
        issues.push(`Legacy @sitecore-jss reference found in ${path.relative(targetDir, file)}`);
      }
    }

    if (/\bSitecore\.Mvc\b|\bGlass\.Mapper\b|<TargetFrameworkVersion>v4\./i.test(content)) {
      legacyJssFound = true;
      issues.push(`Legacy Sitecore XP .NET Framework pattern found in ${path.relative(targetDir, file)}`);
    }
  }

  if (!contentSdkFound) {
    issues.push("Missing @sitecore-content-sdk/nextjs dependency or configuration.");
  }

  const ok = contentSdkFound && !legacyJssFound && issues.length === 0;

  const result = {
    ok,
    platform: "sitecore",
    generation: "modern",
    fixture,
    contentSdkFound,
    legacyJssFound,
    hasEdgeConfig,
    hasXmCloudBuild,
    multisiteConfigured,
    detectedPackages: Array.from(detectedPackages).sort(),
    issues
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!ok && !noFail) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
