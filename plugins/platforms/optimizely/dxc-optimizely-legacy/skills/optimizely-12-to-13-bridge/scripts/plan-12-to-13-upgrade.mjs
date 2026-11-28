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
  const csprojFiles = files.filter((f) => f.toLowerCase().endsWith(".csproj"));

  let sourceFramework = null;
  const detectedPackages = [];

  for (const csproj of csprojFiles) {
    const xml = await fs.readFile(csproj, "utf8");
    const tfmMatch = /<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/i.exec(xml);
    if (tfmMatch && !sourceFramework) {
      sourceFramework = tfmMatch[1].trim();
    }
    const pkgMatches = [...xml.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]+)"(?:\s+Version="([^"]+)")?/gi)];
    for (const m of pkgMatches) {
      detectedPackages.push({ name: m[1], version: m[2] ?? "unspecified" });
    }
  }

  const hasCommerce14 = detectedPackages.some((p) => /^EPiServer\.Commerce\.Core/i.test(p.name));
  const hasFind = detectedPackages.some((p) => /^EPiServer\.Find/i.test(p.name));

  const upgradePhases = [
    {
      phase: 1,
      name: "Pre-Upgrade Remediation on CMS 12",
      actions: [
        ...(hasCommerce14 ? ["Upgrade EPiServer.Commerce.Core to 14.46.0+ to remove BinaryFormatter."] : []),
        ...(hasFind ? ["Inventory EPiServer.Find queries and provision Optimizely Graph sync."] : []),
        "Clear all [Obsolete] CMS 12 compiler warnings."
      ]
    },
    {
      phase: 2,
      name: "Retarget .NET 10 and CMS 13 / Commerce Connect 15",
      actions: [
        "Update TargetFramework to net10.0.",
        "Upgrade EPiServer.CMS to 13.x and EPiServer.Commerce.Core to 15.x.",
        "Switch commerce serialization to System.Text.Json and IPaymentProcessor / IShipmentProcessor."
      ]
    },
    {
      phase: 3,
      name: "Adopt Visual Builder and Opti ID",
      actions: [
        "Configure Opti ID OIDC authentication.",
        "Register Visual Builder Experience types, Blueprints, and Elements."
      ]
    }
  ];

  const result = {
    ok: true,
    platform: "optimizely",
    generation: "legacy",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    sourceFramework,
    targetFramework: "net10.0",
    detectedPackages,
    upgradePhases
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
