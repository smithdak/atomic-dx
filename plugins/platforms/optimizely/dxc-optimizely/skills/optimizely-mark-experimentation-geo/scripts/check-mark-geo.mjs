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
  let hasGraphClient = false;
  let hasLegacyFind = false;
  let hasNet10 = false;

  for (const file of files) {
    if (!/\.(csproj|cs|json|ts|tsx)$/i.test(file)) continue;
    const content = await fs.readFile(file, "utf8");
    if (/net10\.0/i.test(content)) hasNet10 = true;
    if (/Optimizely\.Graph|cg\.optimizely\.com/i.test(content)) hasGraphClient = true;
    if (/\bEPiServer\.Find\b/i.test(content)) hasLegacyFind = true;
  }

  const ok = hasNet10 && hasGraphClient && !hasLegacyFind;
  const result = {
    ok,
    platform: "optimizely",
    generation: "modern",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    markAiOrchestration: {
      brand: "Mark AI (formerly Opal)",
      mcpServers: ["opti-saas-cms", "opti-experimentation"],
      humanApprovalRequired: true
    },
    experimentationFlags: {
      sdkMode: "typed-feature-flags",
      graphCompatible: hasGraphClient
    },
    geoSchemaReady: {
      graphBacked: hasGraphClient,
      recommendedSchemas: ["Organization", "Product", "FAQPage", "Article"],
      legacyFindBleed: hasLegacyFind
    }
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
