#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_COVEO = {
  searchHub: "b2b-storefront-search",
  pipeline: "dxp-commerce-prod",
  dxpTarget: "sitecore-optimizely-umbraco-headless",
  sdk: "@coveo/headless",
  auth: {
    serverSideTokenMinting: true,
    tokenTtlSeconds: 1800,
    rawApiKeyInClientBundle: false,
    securityTrimmingEnabled: true
  },
  mlModels: {
    automaticRelevanceTuning: true,
    querySuggestions: true,
    dynamicNavigationExperience: true
  },
  merchandising: {
    outOfStockDemotionEnabled: true,
    buyerGroupEntitlementFilter: true,
    fallbackRuleConfigured: true,
    zeroResultRatePct: 1.1
  },
  analytics: {
    clickAndCommerceEventsBound: true
  }
};

function validateCoveo(cfg) {
  const findings = [];

  const ttl = Number(cfg?.auth?.tokenTtlSeconds ?? 0);
  const authPass =
    Boolean(cfg?.auth?.serverSideTokenMinting) &&
    ttl > 0 &&
    ttl <= 3600 &&
    cfg?.auth?.rawApiKeyInClientBundle === false &&
    Boolean(cfg?.auth?.securityTrimmingEnabled);

  if (!authPass) {
    findings.push("COVEO_API_KEY_EXPOSED_CLIENT: Require server-side token minting (TTL <= 3600s), zero raw client API key, and security trimming.");
  }

  const mlPass =
    Boolean(cfg?.mlModels?.automaticRelevanceTuning) &&
    Boolean(cfg?.mlModels?.querySuggestions) &&
    Boolean(cfg?.mlModels?.dynamicNavigationExperience);

  if (!mlPass) {
    findings.push("QUERY_PIPELINE_ML_INCOMPLETE: Enable ART, Query Suggestions, and Dynamic Navigation Experience on the pipeline.");
  }

  const zeroRate = Number(cfg?.merchandising?.zeroResultRatePct ?? 100);
  const merchandisingPass =
    Boolean(cfg?.merchandising?.outOfStockDemotionEnabled) &&
    Boolean(cfg?.merchandising?.buyerGroupEntitlementFilter) &&
    Boolean(cfg?.merchandising?.fallbackRuleConfigured) &&
    zeroRate <= 2.5;

  if (!merchandisingPass) {
    findings.push("MERCHANDISING_OOS_LEAK: Require OOS demotion, Buyer Group entitlement filtering, fallback ranking, and zeroResultRatePct <= 2.5.");
  }

  const sdkPass =
    (String(cfg?.sdk ?? "") === "@coveo/headless" || String(cfg?.sdk ?? "") === "@coveo/atomic") &&
    Boolean(cfg?.analytics?.clickAndCommerceEventsBound);

  if (!sdkPass) {
    findings.push("COVEO_ANALYTICS_UNBOUND: Use @coveo/headless or @coveo/atomic with click and commerce analytics bound.");
  }

  const ok = authPass && mlPass && merchandisingPass && sdkPass;
  return {
    ok,
    authPass,
    mlPass,
    merchandisingPass,
    sdkPass,
    zeroResultRatePct: zeroRate,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_COVEO;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validateCoveo(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
