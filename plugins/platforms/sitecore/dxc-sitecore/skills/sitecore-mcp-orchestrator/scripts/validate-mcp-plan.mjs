#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  let planPath = null;
  let fixture = null;
  let selfTest = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--plan" && argv[i + 1]) {
      planPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--fixture" && argv[i + 1]) {
      fixture = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--self-test") {
      selfTest = true;
    }
  }
  return { planPath, fixture, selfTest };
}

function validatePlan(plan) {
  const issues = [];
  const steps = Array.isArray(plan.steps) ? plan.steps : [];
  const checkedReferrersFor = new Set();

  for (let idx = 0; idx < steps.length; idx += 1) {
    const step = steps[idx];
    const tool = String(step.tool ?? "");
    const args = step.args ?? {};

    if (tool === "check_referrers" || tool === "get_item_referrers") {
      if (args.itemId) {
        checkedReferrersFor.add(String(args.itemId));
      }
    }

    if (tool === "delete_item" || tool === "unpublish_item") {
      const targetId = String(args.itemId ?? "");
      if (!targetId || !checkedReferrersFor.has(targetId)) {
        issues.push(
          `Step ${idx + 1} (${tool}) targets '${targetId || "unknown"}' without prior check_referrers/get_item_referrers verification.`
        );
      }
      if (!step.humanApproved) {
        issues.push(`Step ${idx + 1} (${tool}) requires humanApproved: true.`);
      }
    }

    if (tool === "add_component_on_page") {
      for (const reqField of ["siteName", "pageId", "placeholder", "componentId"]) {
        if (!args[reqField]) {
          issues.push(`Step ${idx + 1} (add_component_on_page) missing required arg '${reqField}'.`);
        }
      }
    }

    if (tool === "move_component_on_page") {
      for (const reqField of ["pageId", "instanceId", "targetPlaceholder"]) {
        if (!args[reqField]) {
          issues.push(`Step ${idx + 1} (move_component_on_page) missing required arg '${reqField}'.`);
        }
      }
    }

    if (tool === "set_personalization_variant") {
      if (!args.variantId || !args.audienceRule) {
        issues.push(`Step ${idx + 1} (set_personalization_variant) must define both variantId and audienceRule.`);
      }
    }
  }

  return issues;
}

function runBuiltInSelfTests() {
  const safePlan = {
    steps: [
      { server: "sc-developer", tool: "get_schema", args: { templateId: "hero-banner" } },
      {
        server: "sc-marketer",
        tool: "add_component_on_page",
        args: { siteName: "atomic-enterprise", pageId: "home", placeholder: "headless-main", componentId: "HeroBanner" }
      },
      {
        server: "sc-marketer",
        tool: "move_component_on_page",
        args: { pageId: "home", instanceId: "inst-1", targetPlaceholder: "headless-top", position: 0 }
      },
      {
        server: "sc-marketer",
        tool: "set_personalization_variant",
        args: { pageId: "home", instanceId: "inst-1", variantId: "vip-b2b", audienceRule: "segment:enterprise" }
      },
      { server: "sc-marketer", tool: "check_referrers", args: { itemId: "old-promo-ds" } },
      { server: "sc-marketer", tool: "delete_item", args: { itemId: "old-promo-ds" }, humanApproved: true }
    ]
  };

  const unsafeDeletePlan = {
    steps: [
      { server: "sc-marketer", tool: "delete_item", args: { itemId: "orphan-maybe" }, humanApproved: false }
    ]
  };

  const safeIssues = validatePlan(safePlan);
  const unsafeIssues = validatePlan(unsafeDeletePlan);

  const checks = [
    { name: "valid-sc-developer-and-sc-marketer-plan", passed: safeIssues.length === 0 },
    { name: "reject-delete-without-referrer-check", passed: unsafeIssues.length >= 2 }
  ];

  return {
    checks,
    issues: checks.filter((c) => !c.passed).map((c) => `Self-test failed: ${c.name}`)
  };
}

async function main() {
  const { planPath, fixture, selfTest } = parseArgs(process.argv.slice(2));
  const issues = [];
  const checks = [];

  if (planPath) {
    const raw = await fs.readFile(path.resolve(process.cwd(), planPath), "utf8");
    const planIssues = validatePlan(JSON.parse(raw));
    issues.push(...planIssues);
    checks.push({ name: `plan:${planPath}`, passed: planIssues.length === 0 });
  } else {
    if (fixture) {
      await fs.access(path.resolve(process.cwd(), fixture));
    }
    if (selfTest || !planPath) {
      const st = runBuiltInSelfTests();
      checks.push(...st.checks);
      issues.push(...st.issues);
    }
  }

  const result = {
    ok: issues.length === 0 && checks.every((c) => c.passed),
    platform: "sitecore",
    area: "mcp-orchestrator",
    servers: ["sc-developer", "sc-marketer"],
    checks,
    issues
  };

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
