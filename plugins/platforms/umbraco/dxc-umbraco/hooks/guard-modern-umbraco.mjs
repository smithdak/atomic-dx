#!/usr/bin/env node
/**
 * Antigravity PreToolUse hook for dxc-umbraco (modern Umbraco 17+ / Bellissima).
 * Reads stdin JSON and denies legacy AngularJS (`angular.module("umbraco")`,
 * `angular.module('umbraco')`, or legacy `package.manifest` AngularJS patterns).
 */

const EXPLAIN_MODE = process.argv.includes("--explain");

function readStdin() {
  if (process.stdin.isTTY) {
    return Promise.resolve("");
  }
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
      ? payload.toolCall?.args ?? payload.tool_input ?? payload.input ?? payload.arguments ?? payload
      : payload;

  const strings = collectStrings(target);
  const combined = strings.join("\n");

  if (/angular\s*\.\s*module\s*\(\s*["']umbraco["']/i.test(combined)) {
    return {
      code: "UMBRACO_LEGACY_ANGULARJS_BLOCKED",
      severity: "error",
      message: "Legacy AngularJS `angular.module('umbraco')` pattern is forbidden in modern Umbraco 17+ (Bellissima).",
      remediation: {
        action: "Use Lit Web Components (`UmbLitElement`) registered via `umbraco-package.json`, or switch to the umbraco-legacy pack.",
        from: "angular.module('umbraco')",
        to: "UmbLitElement + umbraco-package.json",
        docs: "plugins/platforms/umbraco/dxc-umbraco/skills/umbraco-bellissima-commerce/SKILL.md",
        alternativePack: "umbraco-legacy (dxc-umbraco-legacy)"
      }
    };
  }

  const hasPackageManifest = /(?:^|[\\/])package\.manifest\b|\bpackage\.manifest\b/i.test(combined);
  const hasLegacyManifestKeys =
    /"(?:propertyEditors|dashboards|sections|parameterEditors|javascript|css)"\s*:/.test(combined) ||
    /~\/App_Plugins\//i.test(combined) ||
    /\bangular(?:js)?\b/i.test(combined);

  if (hasPackageManifest && hasLegacyManifestKeys) {
    return {
      code: "UMBRACO_LEGACY_MANIFEST_BLOCKED",
      severity: "error",
      message: "Legacy AngularJS `package.manifest` pattern is forbidden in modern Umbraco 17+ (Bellissima).",
      remediation: {
        action: "Register backoffice extensions using `umbraco-package.json` and Lit Web Components, or switch to the umbraco-legacy pack.",
        from: "package.manifest (AngularJS)",
        to: "umbraco-package.json (Bellissima)",
        docs: "plugins/platforms/umbraco/dxc-umbraco/skills/umbraco-bellissima-commerce/SKILL.md",
        alternativePack: "umbraco-legacy (dxc-umbraco-legacy)"
      }
    };
  }

  return null;
}

function emit(finding) {
  if (!finding) {
    if (EXPLAIN_MODE) {
      process.stdout.write(
        `${JSON.stringify({
          decision: "allow",
          code: "OK",
          severity: "info",
          message: "Tool call complies with modern Umbraco 17 LTS / Bellissima guardrails.",
          remediation: null
        })}\n`
      );
      return;
    }
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  if (EXPLAIN_MODE) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "deny",
        code: finding.code,
        severity: finding.severity,
        message: finding.message,
        remediation: finding.remediation
      })}\n`
    );
    return;
  }

  const altPack = finding.remediation.alternativePack ?? "none";
  const reason = `[${finding.code}] ${finding.message} Remediation: ${finding.remediation.action} (Docs: ${finding.remediation.docs} | Alt Pack: ${altPack})`;
  process.stdout.write(`${JSON.stringify({ decision: "deny", reason })}\n`);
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

  const finding = detectLegacyPattern(payload);
  emit(finding);
}

main().catch(() => {
  emit(null);
});
