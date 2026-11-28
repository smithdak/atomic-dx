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

function parseSemverTuple(version = "") {
  const parts = version.split(".").map((n) => Number.parseInt(n.replace(/\D.*$/, ""), 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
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

  let targetFramework = null;
  let cmsVersion = null;
  let commerceVersion = null;
  let hasLegacyFind = false;
  const eolFlags = [];

  for (const csproj of csprojFiles) {
    const xml = await fs.readFile(csproj, "utf8");
    const tfmMatch = /<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/i.exec(xml);
    if (tfmMatch && !targetFramework) {
      targetFramework = tfmMatch[1].trim();
    }

    const pkgMatches = [...xml.matchAll(/<(?:PackageReference|PackageVersion)\s+[^>]*Include="([^"]+)"(?:\s+Version="([^"]+)")?/gi)];
    for (const m of pkgMatches) {
      const name = m[1];
      const version = m[2] ?? "0.0.0";
      if (/^EPiServer\.CMS$/i.test(name)) {
        cmsVersion = version;
        const [maj] = parseSemverTuple(version);
        if (maj <= 11) {
          eolFlags.push("CMS 11 (.NET Framework) reached EOL April 10, 2026.");
        } else if (maj === 12) {
          eolFlags.push("CMS 12 (.NET 8) reaches EOL November 2026.");
        }
      }
      if (/^EPiServer\.Find/i.test(name)) {
        hasLegacyFind = true;
        eolFlags.push(`Legacy EPiServer.Find (${version}) detected; plan migration to Optimizely Graph.`);
      }
      if (/^EPiServer\.Commerce\.Core/i.test(name)) {
        commerceVersion = version;
      }
    }
  }

  let commerce14Remediation = { required: false, reason: "No Commerce 14 package detected." };
  if (commerceVersion) {
    const [maj, min] = parseSemverTuple(commerceVersion);
    if (maj === 14 && min < 46) {
      commerce14Remediation = {
        required: true,
        detectedVersion: commerceVersion,
        targetVersion: "14.46.0+",
        reason: "Commerce 14 < 14.46.0 retains BinaryFormatter dependencies incompatible with .NET 10."
      };
      eolFlags.push(`Commerce ${commerceVersion} requires upgrade to 14.46.0+ for BinaryFormatter removal.`);
    } else {
      commerce14Remediation = {
        required: false,
        detectedVersion: commerceVersion,
        targetVersion: "14.46.0+",
        reason: "Commerce version meets 14.46.0+ BinaryFormatter removal threshold."
      };
    }
  }

  const eolStatus = {
    cmsVersion,
    targetFramework,
    isLegacy: eolFlags.length > 0,
    eolFlags
  };

  const result = {
    ok: true,
    platform: "optimizely",
    generation: "legacy",
    fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
    targetFramework,
    eolStatus,
    hasLegacyFind,
    commerce14Remediation
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
