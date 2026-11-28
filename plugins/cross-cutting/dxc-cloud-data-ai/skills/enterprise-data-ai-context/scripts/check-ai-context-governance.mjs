#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_PIPELINE = {
  platform: "databricks-unity-catalog",
  medallionLayers: ["bronze", "silver", "gold"],
  cdpStreamingEnabled: true,
  governance: {
    catalogRbacEnabled: true,
    auditLoggingEnabled: true,
    piiMaskingBeforeEmbedding: true,
    pciRawFieldsBlocked: true
  },
  aiContext: {
    tenantAclPreFilter: true,
    mcpGroundingTokenBudget: 6000,
    citationRequired: true
  },
  ocrNerToErp: {
    minAutoPostConfidence: 0.92,
    humanReviewQueueEnabled: true,
    arithmeticReconciliationRequired: true,
    idempotencyKeyStrategy: "sha256-doc-vendor-po"
  }
};

function validatePipeline(cfg) {
  const findings = [];

  const layers = new Set((cfg?.medallionLayers ?? []).map((l) => String(l).toLowerCase()));
  const lakehousePass =
    layers.has("bronze") &&
    layers.has("silver") &&
    layers.has("gold") &&
    Boolean(cfg?.governance?.catalogRbacEnabled) &&
    Boolean(cfg?.governance?.auditLoggingEnabled);

  if (!lakehousePass) {
    findings.push("UNITY_CATALOG_ACL_MISSING: Require bronze/silver/gold medallion layers with catalog RBAC and audit logging.");
  }

  const contextGovernancePass =
    Boolean(cfg?.governance?.piiMaskingBeforeEmbedding) &&
    Boolean(cfg?.governance?.pciRawFieldsBlocked) &&
    Boolean(cfg?.aiContext?.tenantAclPreFilter) &&
    Number(cfg?.aiContext?.mcpGroundingTokenBudget ?? 0) > 0 &&
    Boolean(cfg?.aiContext?.citationRequired);

  if (!contextGovernancePass) {
    findings.push("CONTEXT_PII_UNMASKED: Require PII masking before embedding, PCI field blocking, tenant ACL pre-filters, and citations.");
  }

  const minConf = Number(cfg?.ocrNerToErp?.minAutoPostConfidence ?? 0);
  const ocrErpPass =
    minConf >= 0.9 &&
    Boolean(cfg?.ocrNerToErp?.humanReviewQueueEnabled) &&
    Boolean(cfg?.ocrNerToErp?.arithmeticReconciliationRequired) &&
    Boolean(cfg?.ocrNerToErp?.idempotencyKeyStrategy);

  if (!ocrErpPass) {
    findings.push("OCR_CONFIDENCE_UNBOUNDED: Require minAutoPostConfidence >= 0.90, human review queue, arithmetic reconciliation, and idempotency key.");
  }

  const ok = lakehousePass && contextGovernancePass && ocrErpPass;
  return {
    ok,
    lakehousePass,
    contextGovernancePass,
    ocrErpPass,
    minAutoPostConfidence: minConf,
    findings
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let cfg = SAMPLE_PIPELINE;
  if (fileIdx !== -1) {
    if (!args[fileIdx + 1]) {
      throw new Error("Missing path after --file");
    }
    cfg = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const result = validatePipeline(cfg);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
