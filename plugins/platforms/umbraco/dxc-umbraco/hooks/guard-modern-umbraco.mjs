#!/usr/bin/env node
/**
 * Antigravity PreToolUse hook for dxc-umbraco (modern Umbraco 17+ / Bellissima).
 * Reads stdin JSON and denies legacy AngularJS (`angular.module("umbraco")`,
 * `angular.module('umbraco')`, or legacy `package.manifest` AngularJS patterns).
 */

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(data));
  });
}

function collectStrings(node, acc = []) {
  if (typeof node === "string") {
    acc.push(node);
    return acc;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectStrings(item, acc);
    return acc;
  }
  if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (key === "hook_event_name" || key === "session_id" || key === "cwd") continue;
      collectStrings(value, acc);
    }
  }
  return acc;
}

function detectLegacyPattern(payload) {
  const target =
    payload && typeof payload === "object"
      ? payload.tool_input ?? payload.input ?? payload.arguments ?? payload
      : payload;

  const strings = collectStrings(target);
  const combined = strings.join("\n");

  if (/angular\s*\.\s*module\s*\(\s*["']umbraco["']/i.test(combined)) {
    return "Legacy AngularJS `angular.module('umbraco')` pattern is forbidden in modern Umbraco 17+ (Bellissima). Use Lit Web Components (`UmbLitElement`) and `umbraco-package.json`.";
  }

  const hasPackageManifest = /(?:^|[\\/])package\.manifest\b|\bpackage\.manifest\b/i.test(combined);
  const hasLegacyManifestKeys =
    /"(?:propertyEditors|dashboards|sections|parameterEditors|javascript|css)"\s*:/.test(combined) ||
    /~\/App_Plugins\//i.test(combined) ||
    /\bangular(?:js)?\b/i.test(combined);

  if (hasPackageManifest && hasLegacyManifestKeys) {
    return "Legacy AngularJS `package.manifest` pattern is forbidden in modern Umbraco 17+ (Bellissima). Register extensions with `umbraco-package.json` instead.";
  }

  return null;
}

async function main() {
  const raw = await readStdin();
  let payload = {};
  if (raw.trim().length > 0) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = { raw };
    }
  }

  const reason = detectLegacyPattern(payload);
  if (reason) {
    process.stdout.write(`${JSON.stringify({ decision: "deny", reason })}\n`);
    return;
  }

  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
}

main().catch(() => {
  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
});
