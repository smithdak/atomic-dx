import { promises as fs } from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      args.fixture = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function walkFiles(dir, acc = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "bin" || entry.name === "obj" || entry.name === ".git") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), args.fixture ?? "benchmarks/fixtures/optimizely-cms13-graph");

  const files = await walkFiles(targetDir);
  const csprojFiles = files.filter((f) => f.toLowerCase().endsWith(".csproj"));
  const codeFiles = files.filter((f) => /\.(cs|json|ts|tsx)$/i.test(f));

  let targetFramework = null;
  let hasCms13 = false;
  let hasGraph = false;
  let hasLegacyFind = false;
  const packages = [];

  for (const csproj of csprojFiles) {
    const xml = await fs.readFile(csproj, "utf8");
    const tfmMatch = /<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/i.exec(xml);
    if (tfmMatch && !targetFramework) {
      targetFramework = tfmMatch[1].trim();
    }
    const pkgMatches = [...xml.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]+)"(?:\s+Version="([^"]+)")?/gi)];
    for (const m of pkgMatches) {
      const name = m[1];
      const version = m[2] ?? "unspecified";
      packages.push({ name, version });
      if (/^EPiServer\.CMS/i.test(name)) {
        const major = Number.parseInt((version.match(/(\d+)/) ?? ["", "0"])[1], 10);
        if (major >= 13) hasCms13 = true;
      }
      if (/^Optimizely\.Graph/i.test(name)) {
        hasGraph = true;
      }
      if (/^EPiServer\.Find/i.test(name)) {
        hasLegacyFind = true;
      }
    }
  }

  for (const file of codeFiles) {
    const content = await fs.readFile(file, "utf8");
    if (/\bEPiServer\.Find\b/i.test(content)) {
      hasLegacyFind = true;
    }
    if (/cg\.optimizely\.com|Optimizely\.Graph/i.test(content)) {
      hasGraph = true;
    }
  }

  const isNet10 = typeof targetFramework === "string" && targetFramework.split(";").some((t) => t.trim() === "net10.0");
  const ok = isNet10 && hasCms13 && hasGraph && !hasLegacyFind;

  const result = {
    ok,
    platform: "optimizely",
    generation: "modern",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    targetFramework,
    hasCms13,
    hasGraph,
    hasLegacyFind,
    packages
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
