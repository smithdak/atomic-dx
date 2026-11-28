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

  let sourceFramework = null;
  let sourceUmbracoVersion = null;
  const manifestsToMigrate = [];

  for (const file of files) {
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");
    const base = path.basename(file);

    if (base.endsWith(".csproj")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFramework>([^<]+)<\/TargetFramework>/i.exec(xml);
      if (tfmMatch) sourceFramework = tfmMatch[1].trim();
      const umbMatch = /Include="Umbraco\.Cms"\s+Version="([^"]+)"/i.exec(xml);
      if (umbMatch) sourceUmbracoVersion = umbMatch[1].trim();
    }

    if (base === "package.manifest") {
      manifestsToMigrate.push({
        sourceManifest: rel,
        targetManifest: "Client/umbraco-package.json",
        targetTech: "Bellissima Lit + TypeScript (UmbLitElement)"
      });
    }
  }

  const cutoverChecklist = [
    "Freeze Umbraco 13 schema changes and export uSync/Deploy baseline + SQL backup.",
    "Upgrade .csproj TargetFramework from net8.0 to net10.0 and Umbraco.Cms to 17.x.",
    "Rewrite App_Plugins package.manifest + AngularJS controllers to umbraco-package.json + Lit Web Components.",
    "Run Umbraco 17 database upgrader on staging restore and rebuild Examine indexes.",
    "Verify UTC publish dates, Content Delivery API parity, and switch plugin from dxc-umbraco-legacy to dxc-umbraco."
  ];

  const ok = Boolean(sourceFramework && sourceUmbracoVersion && manifestsToMigrate.length > 0);

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "legacy",
        bridgeDirection: "umbraco-13-to-17",
        sourceFramework,
        targetFramework: "net10.0",
        sourceUmbracoVersion,
        targetUmbracoVersion: "17.0.0",
        manifestsToMigrate,
        cutoverChecklist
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
