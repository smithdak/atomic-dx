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

function classifySitecoreVersion(versionStr) {
  const v = String(versionStr || "");
  if (/^9\./.test(v)) return "xp-9";
  if (/^10\.[01](?:\.|$)/.test(v)) return "xp-10.0-10.1";
  if (/^10\.[23](?:\.|$)/.test(v)) return "xp-10.2-10.3";
  if (/^10\.4(?:\.|$)/.test(v)) return "xp-10.4";
  return "unknown";
}

async function main() {
  const { fixture } = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), fixture);
  await fs.access(targetDir);

  const files = await walkFiles(targetDir);
  const detectedPackages = [];
  const targetFrameworks = new Set();
  const eolFindings = [];
  let highestRisk = "low";
  let detectedSitecoreBand = "unknown";

  const elevateRisk = (level) => {
    const order = { low: 0, medium: 1, high: 2 };
    if (order[level] > order[highestRisk]) {
      highestRisk = level;
    }
  };

  for (const file of files) {
    const base = path.basename(file);
    const ext = path.extname(file).toLowerCase();
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");

    if (ext === ".csproj") {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatches = [
        ...xml.matchAll(/<TargetFramework>([^<]+)<\/TargetFramework>/gi),
        ...xml.matchAll(/<TargetFrameworkVersion>v?([^<]+)<\/TargetFrameworkVersion>/gi)
      ];
      for (const m of tfmMatches) {
        const raw = m[1].trim();
        const normalized = raw === "4.8" ? "net48" : raw;
        targetFrameworks.add(normalized);
      }
      const refMatches = xml.matchAll(/<Reference\s+Include="([^",]+),\s*Version=([^",]+)/gi);
      for (const m of refMatches) {
        const id = m[1].trim();
        const ver = m[2].trim();
        detectedPackages.push({ id, version: ver, source: rel });
        if (id === "Sitecore.Kernel") {
          detectedSitecoreBand = classifySitecoreVersion(ver);
        }
      }
    }

    if (base === "packages.config") {
      const xml = await fs.readFile(file, "utf8");
      const pkgMatches = xml.matchAll(/<package\s+id="([^"]+)"\s+version="([^"]+)"(?:\s+targetFramework="([^"]+)")?/gi);
      for (const m of pkgMatches) {
        const id = m[1].trim();
        const version = m[2].trim();
        const tfm = m[3]?.trim();
        if (tfm) targetFrameworks.add(tfm);
        detectedPackages.push({ id, version, source: rel });
        if (id === "Sitecore.Kernel") {
          detectedSitecoreBand = classifySitecoreVersion(version);
        }
      }
    }

    if (base === "package.json") {
      const pkg = JSON.parse(await fs.readFile(file, "utf8"));
      const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
      for (const [id, version] of Object.entries(allDeps)) {
        if (id.startsWith("@sitecore-jss/")) {
          detectedPackages.push({ id, version: String(version), source: rel });
          elevateRisk("medium");
          eolFindings.push(
            `Legacy headless SDK '${id}@${version}' detected in ${rel}; target @sitecore-content-sdk/nextjs 1.x+ for modernization.`
          );
        }
      }
    }
  }

  if (targetFrameworks.has("net48")) {
    elevateRisk("medium");
    eolFindings.push(
      "Solution targets .NET Framework 4.8 (net48) with Sitecore.Mvc / Sitecore.LayoutService legacy XP runtime."
    );
  }

  if (detectedSitecoreBand === "xp-9" || detectedSitecoreBand === "xp-10.0-10.1") {
    elevateRisk("high");
    eolFindings.push(
      `Detected ${detectedSitecoreBand}: XP 10.0-10.1 reaches mainstream EOL on Dec 31, 2026 (paid extended support model active since June 2026).`
    );
  } else if (detectedSitecoreBand === "xp-10.2-10.3") {
    elevateRisk("medium");
    eolFindings.push(
      "Detected XP 10.2-10.3: plan upgrade to XP 10.4.1 (.NET 8 Identity Server, Solr 9.8.1) or migrate to SitecoreAI Content SDK."
    );
  } else if (detectedSitecoreBand === "xp-10.4") {
    elevateRisk("medium");
    eolFindings.push(
      "Detected XP 10.4.x on net48: confirm 10.4.1 cumulative patches, .NET 8 Identity Server, and Solr 9.8.1 while planning SitecoreAI Content SDK migration."
    );
  }

  const tfmList = Array.from(targetFrameworks).sort();
  const recommendedPath =
    detectedSitecoreBand === "xp-9" || detectedSitecoreBand === "xp-10.0-10.1"
      ? "Urgent: migrate to SitecoreAI Content SDK 1.x+ before Dec 31, 2026 EOL (or apply interim XP 10.4.1 / paid extended support bridge)."
      : "Maintain XP 10.4.1 (.NET 8 Identity Server + Solr 9.8.1) security posture and execute wave-based migration to SitecoreAI Content SDK 1.x+.";

  const result = {
    ok: detectedPackages.length > 0,
    platform: "sitecore",
    generation: "legacy",
    fixture,
    targetFramework: tfmList[0] ?? "unknown",
    targetFrameworks: tfmList,
    detectedSitecoreBand,
    detectedPackages,
    eolRisk: highestRisk,
    eolFindings,
    recommendedPath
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
