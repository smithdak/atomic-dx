#!/usr/bin/env node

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
    name: "@sitecore-jss",
    regex: /@sitecore-jss(?:\/[a-z0-9._-]+)?/i,
    advice: "Use @sitecore-content-sdk/nextjs (1.x+) instead of legacy @sitecore-jss packages in modern SitecoreAI / XM Cloud projects."
  },
  {
    name: "Sitecore.Mvc",
    regex: /\bSitecore\.Mvc\b/i,
    advice: "Sitecore.Mvc is a legacy XP server-side rendering API; use Sitecore Content SDK Next.js App Router components instead."
  },
  {
    name: "Glass.Mapper",
    regex: /\bGlass\.Mapper\b/i,
    advice: "Glass.Mapper is a legacy XP ORM; use Experience Edge GraphQL and Content SDK typed layout data instead."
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
  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
}

function deny(reason) {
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
      deny(
        `Blocked legacy XP pattern "${pattern.name}" in modern SitecoreAI project (dxc-sitecore guard; switch to dxc-sitecore-legacy / sitecore-legacy pack for XP maintenance). ${pattern.advice}`
      );
      return;
    }
  }

  allow();
}

main().catch(() => {
  allow();
});
