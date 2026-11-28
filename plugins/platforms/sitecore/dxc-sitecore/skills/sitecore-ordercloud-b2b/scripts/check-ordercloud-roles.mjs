#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

const ALLOWED_POST_CHECKOUT_ROLES = new Set(["OrderEditAfterSubmit", "OrderAdmin"]);
const FORBIDDEN_POST_CHECKOUT_ROLES = new Set(["Shopper"]);
const VALID_COLLECTION_TYPES = new Set(["bundle", "subscription", "registry"]);

function parseArgs(argv) {
  let fixture = null;
  let configFile = null;
  let selfTest = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--fixture" && argv[i + 1]) {
      fixture = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--config" && argv[i + 1]) {
      configFile = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--self-test") {
      selfTest = true;
    }
  }
  return { fixture, configFile, selfTest };
}

function validateOrderCloudPolicy(policy) {
  const issues = [];
  const profiles = Array.isArray(policy.securityProfiles) ? policy.securityProfiles : [];
  const buyerGroups = Array.isArray(policy.buyerGroups) ? policy.buyerGroups : [];
  const collections = Array.isArray(policy.productCollections) ? policy.productCollections : [];
  const webhooks = Array.isArray(policy.webhooks) ? policy.webhooks : [];

  for (const profile of profiles) {
    const roles = Array.isArray(profile.roles) ? profile.roles : [];
    const allowsPostCheckoutEdit = Boolean(profile.allowsPostCheckoutEdit);

    if (allowsPostCheckoutEdit) {
      const hasRequired = roles.some((r) => ALLOWED_POST_CHECKOUT_ROLES.has(r));
      const hasForbiddenShopper = roles.some((r) => FORBIDDEN_POST_CHECKOUT_ROLES.has(r));
      if (!hasRequired) {
        issues.push(
          `SecurityProfile '${profile.id}' allows post-checkout edits without OrderEditAfterSubmit or OrderAdmin.`
        );
      }
      if (hasForbiddenShopper) {
        issues.push(
          `SecurityProfile '${profile.id}' pairs Shopper with post-checkout order mutation privileges.`
        );
      }
    }
  }

  for (const bg of buyerGroups) {
    if (!bg.id || !bg.catalogId) {
      issues.push(`BuyerGroup '${bg.id ?? "unknown"}' must specify both id and catalogId.`);
    }
  }

  for (const col of collections) {
    if (!VALID_COLLECTION_TYPES.has(col.type)) {
      issues.push(
        `ProductCollection '${col.id ?? "unknown"}' has invalid type '${col.type}'; expected bundle | subscription | registry.`
      );
    }
  }

  for (const hook of webhooks) {
    if (!hook.hmacHeader || hook.hmacHeader !== "X-oc-hash") {
      issues.push(`Webhook '${hook.event ?? "unknown"}' must verify X-oc-hash HMAC signature.`);
    }
  }

  return issues;
}

function runBuiltInSelfTests() {
  const validFixture = {
    securityProfiles: [
      { id: "storefront-shopper", roles: ["Shopper", "CatalogReader"], allowsPostCheckoutEdit: false },
      { id: "oms-post-submit-agent", roles: ["OrderEditAfterSubmit", "OrderAdmin"], allowsPostCheckoutEdit: true }
    ],
    buyerGroups: [
      { id: "enterprise-north-america", catalogId: "b2b-master-catalog" }
    ],
    productCollections: [
      { id: "starter-kit-bundle", type: "bundle" },
      { id: "monthly-replenishment", type: "subscription" },
      { id: "project-bom-list", type: "registry" }
    ],
    webhooks: [
      { event: "order.submit", hmacHeader: "X-oc-hash", target: "erp-oms-queue" }
    ]
  };

  const invalidShopperFixture = {
    securityProfiles: [
      { id: "unsafe-shopper-edit", roles: ["Shopper"], allowsPostCheckoutEdit: true }
    ]
  };

  const validIssues = validateOrderCloudPolicy(validFixture);
  const invalidIssues = validateOrderCloudPolicy(invalidShopperFixture);

  const checks = [
    {
      name: "valid-b2b-rbac-and-collections",
      passed: validIssues.length === 0
    },
    {
      name: "reject-shopper-post-checkout-edit",
      passed: invalidIssues.length >= 2
    }
  ];

  return {
    checks,
    issues: checks.filter((c) => !c.passed).map((c) => `Self-test failed: ${c.name}`)
  };
}

async function main() {
  const { fixture, configFile, selfTest } = parseArgs(process.argv.slice(2));
  const issues = [];
  const checks = [];

  if (configFile) {
    const raw = await fs.readFile(path.resolve(process.cwd(), configFile), "utf8");
    const parsed = JSON.parse(raw);
    const configIssues = validateOrderCloudPolicy(parsed);
    issues.push(...configIssues);
    checks.push({ name: `config:${configFile}`, passed: configIssues.length === 0 });
  } else if (fixture) {
    const fixtureDir = path.resolve(process.cwd(), fixture);
    await fs.access(fixtureDir);
    const candidatePath = path.join(fixtureDir, "ordercloud.config.json");
    let foundConfig = false;
    try {
      const raw = await fs.readFile(candidatePath, "utf8");
      foundConfig = true;
      const parsed = JSON.parse(raw);
      const configIssues = validateOrderCloudPolicy(parsed);
      issues.push(...configIssues);
      checks.push({ name: "fixture-ordercloud-config", passed: configIssues.length === 0 });
    } catch {
      foundConfig = false;
    }
    if (!foundConfig || selfTest) {
      const st = runBuiltInSelfTests();
      checks.push(...st.checks);
      issues.push(...st.issues);
    }
  } else {
    const st = runBuiltInSelfTests();
    checks.push(...st.checks);
    issues.push(...st.issues);
  }

  const result = {
    ok: issues.length === 0 && checks.every((c) => c.passed),
    platform: "sitecore",
    area: "ordercloud",
    postCheckoutRequiredRoles: Array.from(ALLOWED_POST_CHECKOUT_ROLES),
    forbiddenPostCheckoutRoles: Array.from(FORBIDDEN_POST_CHECKOUT_ROLES),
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
