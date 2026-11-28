#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_SLA = {
  serviceTier: "enterprise-24x7",
  sla: {
    availabilityTargetPct: 99.95,
    sev1ResponseMinutes: 15,
    sev2ResponseMinutes: 30,
    errorBudgetBurnAlertEnabled: true
  },
  observability: {
    openTelemetryEnabled: true,
    appInsightsConnected: true,
    syntheticProbes: ["checkout-e2e", "search-query", "login-auth"],
    predictiveAlerts: ["cert-expiry-21d", "pool-saturation-80pct", "dlq-growth", "heap-slope"]
  },
  patching: {
    cumulativeZeroDowntimeStrategy: "blue-green-slot-swap",
    canaryBakeMinutes: 15,
    automatedRollbackProbe: true
  }
};

function validateSla(cfg) {
  const findings = [];

  const availability = Number(cfg?.sla?.availabilityTargetPct ?? 0);
  const sev1 = Number(cfg?.sla?.sev1ResponseMinutes ?? 999);
  const slaPass =
    availability >= 99.95 &&
    sev1 > 0 &&
    sev1 <= 15 &&
    Boolean(cfg?.sla?.errorBudgetBurnAlertEnabled);

  if (!slaPass) {
    findings.push("SLA_RESPONSE_TARGET_BREACH_RISK: Require availabilityTargetPct >= 99.95, sev1ResponseMinutes <= 15, and errorBudgetBurnAlertEnabled.");
  }

  const probes = Array.isArray(cfg?.observability?.syntheticProbes) ? cfg.observability.syntheticProbes : [];
  const predictive = Array.isArray(cfg?.observability?.predictiveAlerts) ? cfg.observability.predictiveAlerts : [];
  const observabilityPass =
    Boolean(cfg?.observability?.openTelemetryEnabled) &&
    Boolean(cfg?.observability?.appInsightsConnected) &&
    probes.length >= 2 &&
    predictive.length >= 3;

  if (!observabilityPass) {
    findings.push("PREDICTIVE_ALERTING_BLIND_SPOT: Require OpenTelemetry + App Insights, >=2 synthetic probes, and >=3 predictive anomaly alerts.");
  }

  const strategy = String(cfg?.patching?.cumulativeZeroDowntimeStrategy ?? "").toLowerCase();
  const patchPass =
    (strategy.includes("blue-green") || strategy.includes("canary") || strategy.includes("rolling")) &&
    Number(cfg?.patching?.canaryBakeMinutes ?? 0) >= 10 &&
    Boolean(cfg?.patching?.automatedRollbackProbe);

  if (!patchPass) {
    findings.push("PATCH_ROLLBACK_UNVERIFIED: Require blue-green/canary zero-downtime patching, >=10m bake, and automatedRollbackProbe.");
  }

  const ok = slaPass && observabilityPass && patchPass;
  return {
    ok,
    slaPass,
    observabilityPass,
    patchPass,
    availabilityTargetPct: availability,
    sev1ResponseMinutes: sev1,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_SLA;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validateSla(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
