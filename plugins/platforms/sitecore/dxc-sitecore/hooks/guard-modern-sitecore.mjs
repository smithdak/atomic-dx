#!/usr/bin/env node

const EXPLAIN_MODE = process.argv.includes("--explain");

const READ_ONLY_TOOLS = new Set([
  "read_file",
  "view_file",
  "grep_search",
  "find_by_name",
  "list_dir",
  "Read",
  "Glob",
  "Grep"
]);

const LEGACY_PATTERNS = [
  {
    code: "SITECORE_LEGACY_JSS_BLOCKED",
    severity: "error",
    regex: /@sitecore-jss(?:\/[a-z0-9._-]+)?/i,
    message: 'Blocked legacy XP pattern "@sitecore-jss" in modern SitecoreAI / XM Cloud project.',
    remediation: {
      action: "Replace @sitecore-jss/* with @sitecore-content-sdk/nextjs (1.x+), or switch to the sitecore-legacy pack for XP 9-10.4 maintenance.",
      from: "@sitecore-jss/*",
      to: "@sitecore-content-sdk/nextjs",
      docs: "plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-content-sdk-arch/SKILL.md",
      alternativePack: "sitecore-legacy (dxc-sitecore-legacy)"
    }
  },
  {
    code: "SITECORE_LEGACY_MVC_BLOCKED",
    severity: "error",
    regex: /\bSitecore\.Mvc\b/i,
    message: 'Blocked legacy XP pattern "Sitecore.Mvc" in modern SitecoreAI / XM Cloud project.',
    remediation: {
      action: "Migrate Sitecore.Mvc renderings to Next.js App Router React Server Components with @sitecore-content-sdk/nextjs, or switch to the sitecore-legacy pack.",
      from: "Sitecore.Mvc",
      to: "@sitecore-content-sdk/nextjs App Router RSC",
      docs: "plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-content-sdk-arch/SKILL.md",
      alternativePack: "sitecore-legacy (dxc-sitecore-legacy)"
    }
  },
  {
    code: "SITECORE_LEGACY_GLASS_BLOCKED",
    severity: "error",
    regex: /\bGlass\.Mapper\b/i,
    message: 'Blocked legacy XP pattern "Glass.Mapper" in modern SitecoreAI / XM Cloud project.',
    remediation: {
      action: "Replace Glass.Mapper ORM models with Experience Edge GraphQL and typed Content SDK layout fields, or switch to the sitecore-legacy pack.",
      from: "Glass.Mapper",
      to: "Experience Edge GraphQL + Content SDK typed fields",
      docs: "plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-content-sdk-arch/SKILL.md",
      alternativePack: "sitecore-legacy (dxc-sitecore-legacy)"
    }
  }
];

function collectStrings(value, out = []) {
  if (typeof value === "string") {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out);
    }
    return out;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) {
      collectStrings(v, out);
    }
  }
  return out;
}

async function readStdin() {
  if (process.stdin.isTTY) {
    return "";
  }
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function allow() {
  if (EXPLAIN_MODE) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "allow",
        code: "OK",
        severity: "info",
        message: "Tool call complies with modern SitecoreAI / Content SDK 1.x+ guardrails.",
        remediation: null
      })}\n`
    );
    return;
  }
  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
}

function deny(pattern) {
  if (EXPLAIN_MODE) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "deny",
        code: pattern.code,
        severity: pattern.severity,
        message: pattern.message,
        remediation: pattern.remediation
      })}\n`
    );
    return;
  }
  const altPack = pattern.remediation.alternativePack ?? "none";
  const reason = `[${pattern.code}] ${pattern.message} Remediation: ${pattern.remediation.action} (Docs: ${pattern.remediation.docs} | Alt Pack: ${altPack})`;
  process.stdout.write(`${JSON.stringify({ decision: "deny", reason })}\n`);
}

async function main() {
  const raw = (await readStdin()).trim();
  if (!raw) {
    allow();
    return;
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    allow();
    return;
  }

  const toolCall = payload?.toolCall ?? payload;
  const toolName = String(toolCall?.name ?? payload?.tool_name ?? "");
  if (READ_ONLY_TOOLS.has(toolName)) {
    allow();
    return;
  }

  const args = toolCall?.args ?? payload?.tool_input ?? payload?.args ?? {};
  const inspectedText = collectStrings(args).join("\n");

  for (const pattern of LEGACY_PATTERNS) {
    if (pattern.regex.test(inspectedText)) {
      deny(pattern);
      return;
    }
  }

  allow();
}

main().catch(() => {
  allow();
});
