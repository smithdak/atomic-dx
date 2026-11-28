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

async function main() {
  const { fixture } = parseArgs(process.argv.slice(2));
  const targetDir = path.resolve(process.cwd(), fixture || "benchmarks/fixtures/umbraco-17-bellissima");
  const manifestPath = path.resolve(
    process.cwd(),
    "plugins/platforms/umbraco/dxc-umbraco/plugin.canonical.json"
  );

  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const servers = Object.keys(manifest.mcpServers || {});
  const hasHosted = Boolean(manifest.mcpServers?.["umbraco-hosted"]);
  const hasCommerce = Boolean(manifest.mcpServers?.["umbraco-commerce"]);
  const approvalGated = Boolean(manifest.capabilities?.humanApprovalRequired);

  let fixtureExists = false;
  try {
    await fs.access(targetDir);
    fixtureExists = true;
  } catch {
    fixtureExists = false;
  }

  const ok = Boolean(fixtureExists && hasHosted && hasCommerce && approvalGated);

  process.stdout.write(
    `${JSON.stringify(
      {
        ok,
        platform: "umbraco",
        generation: "modern",
        fixture: path.relative(process.cwd(), targetDir).replace(/\\/g, "/"),
        serversConfigured: servers,
        hasHostedMcp: hasHosted,
        hasCommerceMcp: hasCommerce,
        humanApprovalRequired: approvalGated,
        chainingMode: "umbraco-base-mcp-sdk"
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
