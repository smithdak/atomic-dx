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
  const targetDir = path.resolve(process.cwd(), args.fixture ?? "benchmarks/fixtures/optimizely-cms12-find");

  const files = await walkFiles(targetDir);
  const findUsages = [];
  const obsoletePatterns = [];
  const binaryFormatterUsages = [];
  let targetFramework = null;

  for (const file of files) {
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");
    const lower = file.toLowerCase();

    if (lower.endsWith(".csproj") || lower.endsWith("directory.packages.props")) {
      const xml = await fs.readFile(file, "utf8");
      const tfmMatch = /<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/i.exec(xml);
      if (tfmMatch && !targetFramework) {
        targetFramework = tfmMatch[1].trim();
      }
      const pkgMatches = [...xml.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]*EPiServer\.Find[^"]*)"(?:\s+Version="([^"]+)")?/gi)];
      for (const m of pkgMatches) {
        findUsages.push({
          file: rel,
          kind: "package-reference",
          symbol: m[1],
          version: m[2] ?? "unspecified",
          rewriteTo: "Optimizely.Graph.Client"
        });
      }
    } else if (lower.endsWith(".cs")) {
      const code = await fs.readFile(file, "utf8");
      const findPatterns = [
        { regex: /\busing\s+EPiServer\.Find[^;]*;/g, kind: "using-directive", rewriteTo: "using Optimizely.Graph.Client;" },
        { regex: /\bSearchClient\.Instance\b/g, kind: "search-client", rewriteTo: "IGraphClient (GraphQL query)" },
        { regex: /\bUnifiedSearchFor\b/g, kind: "unified-search", rewriteTo: "GraphQL _Content union query" },
        { regex: /\bTermsFacetFor\b/g, kind: "facet-query", rewriteTo: "GraphQL facets projection" },
        { regex: /\bGetContentResult\b/g, kind: "content-result", rewriteTo: "GraphQL typed items + cursor pagination" }
      ];
      for (const p of findPatterns) {
        const matches = code.match(p.regex);
        if (matches) {
          findUsages.push({
            file: rel,
            kind: p.kind,
            symbol: matches[0],
            count: matches.length,
            rewriteTo: p.rewriteTo
          });
        }
      }
      if (/\[Obsolete/i.test(code)) {
        obsoletePatterns.push({ file: rel, pattern: "[Obsolete]" });
      }
      if (/\bBinaryFormatter\b/.test(code)) {
        binaryFormatterUsages.push({
          file: rel,
          pattern: "BinaryFormatter",
          rewriteTo: "System.Text.Json"
        });
      }
    }
  }

  const upgradePlan = [
    {
      step: 1,
      action: "Replace EPiServer.Find NuGet packages with Optimizely.Graph.Client.",
      targets: findUsages.filter((u) => u.kind === "package-reference").map((u) => u.symbol)
    },
    {
      step: 2,
      action: "Rewrite SearchClient / IClient / TermsFacetFor / UnifiedSearchFor queries to Optimizely Graph GraphQL.",
      targets: findUsages.filter((u) => u.kind !== "package-reference").map((u) => u.symbol)
    },
    {
      step: 3,
      action: "Replace BinaryFormatter and [Obsolete] CMS 12 APIs ahead of net10.0 compilation.",
      targets: [...binaryFormatterUsages.map((b) => b.file), ...obsoletePatterns.map((o) => o.file)]
    }
  ];

  const result = {
    ok: true,
    platform: "optimizely",
    generation: "legacy",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    targetFramework,
    findUsages,
    obsoletePatterns,
    binaryFormatterUsages,
    upgradePlan
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
