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
  let commerceMajor = null;
  let commerceEdition = "unknown";
  const legacyIssues = [];

  for (const csproj of csprojFiles) {
    const xml = await fs.readFile(csproj, "utf8");
    const tfmMatch = /<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/i.exec(xml);
    if (tfmMatch && !targetFramework) {
      targetFramework = tfmMatch[1].trim();
    }

    const pkgMatches = [...xml.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]+)"(?:\s+Version="([^"]+)")?/gi)];
    for (const m of pkgMatches) {
      const name = m[1];
      const version = m[2] ?? "";
      if (/^EPiServer\.Commerce\.Core/i.test(name)) {
        const major = Number.parseInt((version.match(/(\d+)/) ?? ["", "0"])[1], 10);
        commerceMajor = major;
        commerceEdition = major >= 15 ? "commerce-connect-15" : `commerce-${major}`;
        if (major < 15) {
          legacyIssues.push(`Found ${name}@${version}; Commerce Connect 15+ is required for modern .NET 10.`);
        }
      }
      if (/ConfiguredCommerce|Insite/i.test(name)) {
        commerceEdition = "configured-commerce";
      }
      if (/^Newtonsoft\.Json$/i.test(name)) {
        legacyIssues.push("Detected Newtonsoft.Json package in modern commerce project; prefer System.Text.Json.");
      }
    }
  }

  for (const file of codeFiles) {
    const content = await fs.readFile(file, "utf8");
    const rel = path.relative(targetDir, file).replace(/\\/g, "/");
    if (/\bBinaryFormatter\b/.test(content)) {
      legacyIssues.push(`${rel}: BinaryFormatter usage detected.`);
    }
    if (/\b(CreditCardNumber|PrimaryAccountNumber|Cvv2|StoreCreditCard)\b/i.test(content)) {
      legacyIssues.push(`${rel}: Direct card storage field/API detected (PCI violation).`);
    }
    if (/\bNewtonsoft\.Json\b/.test(content) && /\b(OrderGroup|PurchaseOrder|IPaymentProcessor|Cart)\b/.test(content)) {
      legacyIssues.push(`${rel}: Newtonsoft.Json used in commerce order workflow.`);
    }
  }

  const isNet10 = typeof targetFramework === "string" && targetFramework.split(";").some((t) => t.trim() === "net10.0");
  const pciCompliant = legacyIssues.every((i) => !i.includes("PCI") && !i.includes("BinaryFormatter"));
  const ok = isNet10 && (commerceMajor === null || commerceMajor >= 15) && legacyIssues.length === 0;

  const result = {
    ok,
    platform: "optimizely",
    generation: "modern",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    targetFramework,
    commerceEdition,
    pciCompliant,
    serializationStandard: "System.Text.Json",
    legacyIssues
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
