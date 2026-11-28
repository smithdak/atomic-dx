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
  let angularJsFiles = 0;

  for (const file of files) {
    const base = path.basename(file);
    if (base.endsWith(".csproj")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFramework>([^<]+)<\/TargetFramework>/i.exec(xml);
      if (tfmMatch) targetFramework = tfmMatch[1].trim();
      const umbMatch = /Include="Umbraco\.Cms"\s+Version="([^"]+)"/i.exec(xml);
      if (umbMatch) umbracoVersion = umbMatch[1].trim();
    } else if (base === "package.manifest" || base.endsWith(".controller.js")) {
      angularJsFiles += 1;
    }
  }

  const major = umbracoVersion ? Number.parseInt(umbracoVersion.split(".")[0], 10) : 0;
  let eolRisk = "unknown";
  let eolDeadlines = {};
  if (major === 13 || targetFramework === "net8.0") {
    eolRisk = "high-eol-double-whammy";
    eolDeadlines = { dotnet8: "2026-11-10", umbraco13Lts: "2026-12-14", xltsRequiredAfter: "2026-12-14" };
  } else if (major === 8 || major === 10) {
    eolRisk = "critical-past-eol";
    eolDeadlines = { umbraco8: "2025-02-24", umbraco10: "2025-06-16" };
  }

  const ok = Boolean(targetFramework && umbracoVersion && major > 0 && major <= 13);

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "legacy",
        targetFramework,
        umbracoVersion,
        eolRisk,
        eolDeadlines,
        angularJsFiles,
        recommendedTarget: "Umbraco 17 LTS (net10.0)"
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
