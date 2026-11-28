import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type DetectedPlatform = "sitecore" | "optimizely" | "umbraco" | "unknown";
export type DetectedGeneration = "modern" | "legacy" | "hybrid" | "unknown";

export interface DetectedPackage {
  name: string;
  version?: string;
  source: string;
}

export interface DetectionResult {
  targetDir: string;
  platform: DetectedPlatform;
  generation: DetectedGeneration;
  targetFrameworks: string[];
  detectedPackages: DetectedPackage[];
  detectedVersions: Record<string, string>;
  eolFlags: string[];
  recommendedPack: string;
  secondaryPacks: string[];
  evidence: string[];
}

async function walkProjectFiles(dir: string, acc: string[], depth = 0): Promise<void> {
  if (depth > 6) return;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "bin" || entry.name === "obj" || entry.name === ".git") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkProjectFiles(full, acc, depth + 1);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
}

function parseMajorVersion(version?: string): number | null {
  if (!version) return null;
  const match = version.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function addPkg(
  packages: DetectedPackage[],
  versions: Record<string, string>,
  name: string,
  version: string | undefined,
  source: string
): void {
  packages.push({ name, ...(version ? { version } : {}), source });
  if (version && !versions[name]) {
    versions[name] = version;
  }
}

export async function detectProject(targetDir: string): Promise<DetectionResult> {
  const absDir = path.resolve(targetDir);
  const files: string[] = [];
  await walkProjectFiles(absDir, files);

  const targetFrameworks = new Set<string>();
  const detectedPackages: DetectedPackage[] = [];
  const detectedVersions: Record<string, string> = {};
  const eolFlags: string[] = [];
  const evidence: string[] = [];

  let sitecoreModern = 0;
  let sitecoreLegacy = 0;
  let optimizelyModern = 0;
  let optimizelyLegacy = 0;
  let umbracoModern = 0;
  let umbracoLegacy = 0;
  let commerceDetected = false;

  for (const file of files) {
    const rel = path.relative(absDir, file).replace(/\\/g, "/");
    const base = path.basename(file).toLowerCase();

    if (base.endsWith(".csproj") || base === "directory.packages.props") {
      const content = await readFile(file, "utf8");
      const tfmMatches = [...content.matchAll(/<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/gi)];
      for (const m of tfmMatches) {
        for (const tfm of m[1].split(";").map((s) => s.trim()).filter(Boolean)) {
          targetFrameworks.add(tfm);
          if (tfm.toLowerCase().startsWith("net4")) {
            eolFlags.push(`Legacy .NET Framework TFM '${tfm}' in ${rel}`);
          }
        }
      }

      const pkgRefs = [
        ...content.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]+)"(?:[^>]*Version="([^"]+)")?/gi)
      ];
      for (const m of pkgRefs) {
        const pkgName = m[1];
        const pkgVer = m[2];
        addPkg(detectedPackages, detectedVersions, pkgName, pkgVer, rel);

        if (/^Sitecore\.(Kernel|Mvc|ContentSearch)/i.test(pkgName)) {
          sitecoreLegacy += 2;
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        } else if (/^Sitecore\.AspNetCore/i.test(pkgName)) {
          sitecoreModern += 2;
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        }

        if (/^EPiServer\.CMS/i.test(pkgName)) {
          const major = parseMajorVersion(pkgVer);
          if (major !== null && major >= 13) {
            optimizelyModern += 3;
          } else {
            optimizelyLegacy += 3;
          }
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        } else if (/^EPiServer\.Find/i.test(pkgName)) {
          optimizelyLegacy += 2;
          eolFlags.push(`Legacy Optimizely Search & Navigation (EPiServer.Find) in ${rel}`);
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        } else if (/^Optimizely\.Graph/i.test(pkgName)) {
          optimizelyModern += 2;
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        } else if (/^EPiServer\.Commerce/i.test(pkgName)) {
          commerceDetected = true;
          const major = parseMajorVersion(pkgVer);
          if (major !== null && major >= 15) optimizelyModern += 1;
          else if (major !== null && major <= 14) optimizelyLegacy += 1;
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        }

        if (/^Umbraco\.Cms/i.test(pkgName)) {
          const major = parseMajorVersion(pkgVer);
          if (major !== null && major >= 14) {
            umbracoModern += 3;
          } else {
            umbracoLegacy += 3;
            if (major === 13) {
              eolFlags.push(`Umbraco 13 LTS approaching EOL / legacy AngularJS backoffice in ${rel}`);
            }
          }
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        } else if (/^Umbraco\.Commerce/i.test(pkgName)) {
          commerceDetected = true;
          evidence.push(`${rel}: ${pkgName}@${pkgVer ?? "unknown"}`);
        }
      }
    } else if (base === "packages.config") {
      const content = await readFile(file, "utf8");
      const pkgMatches = [...content.matchAll(/<package\s+[^>]*id="([^"]+)"(?:\s+version="([^"]+)")?/gi)];
      for (const m of pkgMatches) {
        addPkg(detectedPackages, detectedVersions, m[1], m[2], rel);
        if (/^Sitecore\./i.test(m[1])) {
          sitecoreLegacy += 2;
          evidence.push(`${rel}: ${m[1]}@${m[2] ?? "unknown"}`);
        } else if (/^EPiServer\./i.test(m[1])) {
          optimizelyLegacy += 2;
          evidence.push(`${rel}: ${m[1]}@${m[2] ?? "unknown"}`);
        } else if (/^Umbraco/i.test(m[1])) {
          umbracoLegacy += 2;
          evidence.push(`${rel}: ${m[1]}@${m[2] ?? "unknown"}`);
        }
      }
      eolFlags.push(`Legacy NuGet packages.config detected at ${rel}`);
    } else if (base === "package.json") {
      try {
        const pkgJson = JSON.parse(await readFile(file, "utf8")) as {
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        };
        const allDeps = { ...(pkgJson.dependencies ?? {}), ...(pkgJson.devDependencies ?? {}) };
        for (const [dep, ver] of Object.entries(allDeps)) {
          if (
            dep.startsWith("@sitecore") ||
            dep.startsWith("@optimizely") ||
            dep.startsWith("@umbraco") ||
            dep.includes("ordercloud")
          ) {
            addPkg(detectedPackages, detectedVersions, dep, ver, rel);
          }
          if (dep.startsWith("@sitecore-content-sdk/") || dep.startsWith("@sitecore-cloudsdk/")) {
            sitecoreModern += 3;
            evidence.push(`${rel}: ${dep}@${ver}`);
          } else if (dep.startsWith("@sitecore-jss/")) {
            sitecoreLegacy += 2;
            eolFlags.push(`Legacy Sitecore JSS SDK (${dep}) detected in ${rel}`);
            evidence.push(`${rel}: ${dep}@${ver}`);
          }
          if (dep.includes("ordercloud") || dep.includes("commerce")) {
            commerceDetected = true;
          }
        }
      } catch {
        // Ignore malformed package.json
      }
    } else if (base === "sitecore.config.ts" || base === "xmcloud.build.json") {
      sitecoreModern += 2;
      evidence.push(`${rel}: SitecoreAI / XM Cloud config`);
    } else if (base === "umbraco-package.json") {
      umbracoModern += 2;
      evidence.push(`${rel}: Umbraco Bellissima manifest`);
    } else if (base === "package.manifest" && rel.toLowerCase().includes("app_plugins")) {
      umbracoLegacy += 2;
      eolFlags.push(`Legacy AngularJS App_Plugins package.manifest at ${rel}`);
      evidence.push(`${rel}: Umbraco legacy App_Plugins manifest`);
    } else if (base.endsWith(".sln")) {
      evidence.push(`${rel}: solution file`);
    }
  }

  const scores: Array<{ platform: DetectedPlatform; modern: number; legacy: number; total: number }> = [
    { platform: "sitecore", modern: sitecoreModern, legacy: sitecoreLegacy, total: sitecoreModern + sitecoreLegacy },
    {
      platform: "optimizely",
      modern: optimizelyModern,
      legacy: optimizelyLegacy,
      total: optimizelyModern + optimizelyLegacy
    },
    { platform: "umbraco", modern: umbracoModern, legacy: umbracoLegacy, total: umbracoModern + umbracoLegacy }
  ];
  scores.sort((a, b) => b.total - a.total);
  const top = scores[0];

  let platform: DetectedPlatform = "unknown";
  let generation: DetectedGeneration = "unknown";
  let recommendedPack = "strategy";

  if (top.total > 0) {
    platform = top.platform;
    if (top.modern > 0 && top.legacy > 0) {
      generation = "hybrid";
      recommendedPack =
        platform === "sitecore"
          ? "sitecore-migrate"
          : platform === "optimizely"
            ? "optimizely-migrate"
            : "umbraco-migrate";
    } else if (top.modern > 0) {
      generation = "modern";
      recommendedPack = platform;
    } else {
      generation = "legacy";
      recommendedPack =
        platform === "sitecore"
          ? "sitecore-legacy"
          : platform === "optimizely"
            ? "optimizely-legacy"
            : "umbraco-legacy";
    }
  }

  const secondaryPacks: string[] = [];
  if (commerceDetected) secondaryPacks.push("commerce");

  return {
    targetDir: absDir,
    platform,
    generation,
    targetFrameworks: [...targetFrameworks].sort(),
    detectedPackages,
    detectedVersions,
    eolFlags: [...new Set(eolFlags)],
    recommendedPack,
    secondaryPacks,
    evidence: [...new Set(evidence)]
  };
}
