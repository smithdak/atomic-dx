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
  const targetDir = path.resolve(process.cwd(), fixture || "benchmarks/fixtures/umbraco-17-bellissima");
  const files = await walkFiles(targetDir);

  let targetFramework = null;
  let umbracoVersion = null;
  let hasModernManifest = false;
  let hasLegacySignals = false;

  for (const file of files) {
    const base = path.basename(file);
    if (base.endsWith(".csproj")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFramework>([^<]+)<\/TargetFramework>/i.exec(xml);
      if (tfmMatch) targetFramework = tfmMatch[1].trim();
      const umbMatch = /Include="Umbraco\.Cms"\s+Version="([^"]+)"/i.exec(xml);
      if (umbMatch) umbracoVersion = umbMatch[1].trim();
    } else if (base === "umbraco-package.json") {
      hasModernManifest = true;
    } else if (base === "package.manifest") {
      hasLegacySignals = true;
    } else if (base.endsWith(".js") || base.endsWith(".ts")) {
      const text = await fs.readFile(file, "utf8");
      if (/angular\.module\(\s*["']umbraco["']\s*\)/i.test(text)) {
        hasLegacySignals = true;
      }
    }
  }

  const isNet10OrHigher = typeof targetFramework === "string" && /^net1\d\.\d+$/i.test(targetFramework);
  const ok = Boolean(isNet10OrHigher && umbracoVersion && !hasLegacySignals);

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "modern",
        fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
        targetFramework,
        umbracoVersion,
        ltsSupportWindow: "through late 2028",
        hasModernManifest,
        hasLegacySignals,
        recommendedMcp: "@umbraco-cms/mcp-hosted"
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
