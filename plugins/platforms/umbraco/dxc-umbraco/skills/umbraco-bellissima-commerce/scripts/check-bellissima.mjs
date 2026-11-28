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
  let commerceVersion = null;
  let hasBellissimaManifest = false;
  let hasLegacyAppPlugins = false;
  const extensionTypes = [];
  const litElements = [];

  for (const file of files) {
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");
    const base = path.basename(file);

    if (base.endsWith(".csproj")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFramework>([^<]+)<\/TargetFramework>/i.exec(xml);
      if (tfmMatch) targetFramework = tfmMatch[1].trim();
      const umbMatch = /Include="Umbraco\.Cms"\s+Version="([^"]+)"/i.exec(xml);
      if (umbMatch) umbracoVersion = umbMatch[1].trim();
      const comMatch = /Include="Umbraco\.Commerce"\s+Version="([^"]+)"/i.exec(xml);
      if (comMatch) commerceVersion = comMatch[1].trim();
    }

    if (base === "umbraco-package.json") {
      hasBellissimaManifest = true;
      try {
        const parsed = JSON.parse(await fs.readFile(file, "utf8"));
        if (Array.isArray(parsed.extensions)) {
          for (const ext of parsed.extensions) {
            if (ext && typeof ext.type === "string") {
              extensionTypes.push(ext.type);
            }
          }
        }
      } catch {
        // Ignore malformed JSON; reflected by extensionTypes remaining empty
      }
    }

    if (rel.includes("App_Plugins/") && base === "package.manifest") {
      hasLegacyAppPlugins = true;
    }

    if (base.endsWith(".ts") || base.endsWith(".js")) {
      const text = await fs.readFile(file, "utf8");
      if (/angular\.module\(\s*["']umbraco["']\s*\)/i.test(text)) {
        hasLegacyAppPlugins = true;
      }
      if (/@umbraco-cms\/backoffice\/(?:external\/lit|lit-element)/.test(text) || /extends\s+UmbLitElement\b/.test(text)) {
        litElements.push(rel);
      }
    }
  }

  const ok = Boolean(
    targetFramework &&
      /^net1\d\.\d+$/i.test(targetFramework) &&
      hasBellissimaManifest &&
      !hasLegacyAppPlugins &&
      litElements.length > 0
  );

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "modern",
        targetFramework,
        umbracoVersion,
        commerceVersion,
        hasBellissimaManifest,
        hasLegacyAppPlugins,
        extensionTypes,
        litElements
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
