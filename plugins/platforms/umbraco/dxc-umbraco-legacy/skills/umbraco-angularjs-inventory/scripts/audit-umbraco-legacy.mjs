#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = { fixture: "" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      args.fixture = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function walkFiles(dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "bin" || entry.name === "obj") continue;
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
  const targetDir = path.resolve(process.cwd(), fixture || "benchmarks/fixtures/umbraco-13-eol");
  const files = await walkFiles(targetDir);

  let targetFramework = null;
  let umbracoVersion = null;
  const legacyManifests = [];
  const angularControllers = [];
  const legacyServices = [];

  for (const file of files) {
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");
    const base = path.basename(file);

    if (base.endsWith(".csproj")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFramework>([^<]+)<\/TargetFramework>/i.exec(xml);
      if (tfmMatch) targetFramework = tfmMatch[1].trim();
      const umbMatch = /Include="Umbraco\.Cms"\s+Version="([^"]+)"/i.exec(xml);
      if (umbMatch) umbracoVersion = umbMatch[1].trim();
    }

    if (base === "package.manifest") {
      try {
        const parsed = JSON.parse(await fs.readFile(file, "utf8"));
        const propertyEditors = Array.isArray(parsed.propertyEditors)
          ? parsed.propertyEditors.map((e) => e?.alias || e?.name || "unknown")
          : [];
        const dashboards = Array.isArray(parsed.dashboards)
          ? parsed.dashboards.map((d) => d?.alias || "unknown")
          : [];
        const scripts = Array.isArray(parsed.javascript) ? parsed.javascript : [];
        legacyManifests.push({
          path: rel,
          propertyEditors,
          dashboards,
          javascriptCount: scripts.length
        });
      } catch {
        legacyManifests.push({ path: rel, propertyEditors: [], dashboards: [], javascriptCount: 0 });
      }
    }

    if (base.endsWith(".js")) {
      const text = await fs.readFile(file, "utf8");
      if (/angular\.module\(\s*["']umbraco["']\s*\)/i.test(text)) {
        angularControllers.push(rel);
      }
    }

    if (base.endsWith(".cs")) {
      const text = await fs.readFile(file, "utf8");
      if (/\b(?:IComponent|ComponentComposer|SaveAndPublishWithStatus|UmbracoContext\.Current)\b/.test(text)) {
        legacyServices.push(rel);
      }
    }
  }

  const major = umbracoVersion ? Number.parseInt(umbracoVersion.split(".")[0], 10) : 0;
  let eolRisk = "low";
  if (major === 13 || targetFramework === "net8.0") {
    eolRisk = "high (.NET 8 EOL 2026-11-10 / Umbraco 13 LTS EOL 2026-12-14)";
  } else if (major === 8 || major === 10) {
    eolRisk = "critical (past EOL)";
  }

  const ok = Boolean(targetFramework && legacyManifests.length > 0 && angularControllers.length > 0);

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "legacy",
        targetFramework,
        umbracoVersion,
        legacyManifests,
        angularControllers,
        legacyServices,
        eolRisk
      },
      null,
      2
    )}\n`
  );

  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
