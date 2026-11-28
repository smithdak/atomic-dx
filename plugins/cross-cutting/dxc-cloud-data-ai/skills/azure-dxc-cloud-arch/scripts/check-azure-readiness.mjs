#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_TOPOLOGY = {
  environment: "prod",
  iacTool: "bicep",
  edge: {
    frontDoorTier: "Premium_AzureFrontDoor",
    wafMode: "Prevention",
    privateLinkEnabled: true,
    originPublicAccessDisabled: true
  },
  identity: {
    managedIdentityEnabled: true,
    workloadIdentityEnabled: true,
    keyVaultRbacEnabled: true,
    staticSecretsCount: 0
  },
  compute: {
    host: "aks",
    zoneRedundant: true,
    minReplicas: 3,
    maxReplicas: 24,
    peakOrdersPerHourCapacity: 6000,
    autoscaleRules: ["cpu-65pct", "servicebus-keda-lag"]
  },
  finops: {
    requiredTagsPresent: true,
    tags: ["clientSlug", "environment", "costCenter", "owner"],
    budgetAlertThresholds: [50, 80, 100]
  }
};

function validateTopology(cfg) {
  const findings = [];

  const frontDoorPrivateLinkPass =
    String(cfg?.edge?.frontDoorTier ?? "").toLowerCase().includes("premium") &&
    String(cfg?.edge?.wafMode ?? "").toLowerCase() === "prevention" &&
    Boolean(cfg?.edge?.privateLinkEnabled) &&
    Boolean(cfg?.edge?.originPublicAccessDisabled);

  if (!frontDoorPrivateLinkPass) {
    findings.push("AZURE_PRIVATE_LINK_BYPASSED: Require Front Door Premium, WAF Prevention mode, Private Link, and disabled origin public access.");
  }

  const managedIdentityPass =
    Boolean(cfg?.identity?.managedIdentityEnabled) &&
    Boolean(cfg?.identity?.keyVaultRbacEnabled) &&
    Number(cfg?.identity?.staticSecretsCount ?? 1) === 0;

  if (!managedIdentityPass) {
    findings.push("AZURE_STATIC_CREDENTIAL_DETECTED: Managed Identity + Key Vault RBAC required with zero static secrets.");
  }

  const minReplicas = Number(cfg?.compute?.minReplicas ?? 0);
  const maxReplicas = Number(cfg?.compute?.maxReplicas ?? 0);
  const peakOrders = Number(cfg?.compute?.peakOrdersPerHourCapacity ?? 0);
  const autoscalePass =
    Boolean(cfg?.compute?.zoneRedundant) &&
    minReplicas >= 3 &&
    maxReplicas >= minReplicas * 2 &&
    peakOrders >= 2000 &&
    Array.isArray(cfg?.compute?.autoscaleRules) &&
    cfg.compute.autoscaleRules.length > 0;

  if (!autoscalePass) {
    findings.push("AUTOSCALE_MIN_REPLICA_RISK: Require zoneRedundant=true, minReplicas>=3, maxReplicas>=2x min, peakOrdersPerHourCapacity>=2000, and active autoscaleRules.");
  }

  const iacTool = String(cfg?.iacTool ?? "").toLowerCase();
  const tags = new Set((cfg?.finops?.tags ?? []).map((t) => String(t)));
  const hasCoreTags = ["clientSlug", "environment", "costCenter"].every((t) => tags.has(t));
  const alerts = Array.isArray(cfg?.finops?.budgetAlertThresholds) ? cfg.finops.budgetAlertThresholds : [];
  const iacAndFinOpsPass =
    (iacTool === "bicep" || iacTool === "terraform") &&
    Boolean(cfg?.finops?.requiredTagsPresent) &&
    hasCoreTags &&
    alerts.length >= 2;

  if (!iacAndFinOpsPass) {
    findings.push("FINOPS_BUDGET_UNBOUND: Require bicep/terraform IaC, clientSlug/environment/costCenter tags, and >=2 budget alert thresholds.");
  }

  const ok = frontDoorPrivateLinkPass && managedIdentityPass && autoscalePass && iacAndFinOpsPass;
  return {
    ok,
    frontDoorPrivateLinkPass,
    managedIdentityPass,
    autoscalePass,
    iacAndFinOpsPass,
    peakOrdersPerHourCapacity: peakOrders,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_TOPOLOGY;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validateTopology(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
