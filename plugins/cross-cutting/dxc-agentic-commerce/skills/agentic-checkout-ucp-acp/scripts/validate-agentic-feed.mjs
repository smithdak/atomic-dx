#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

const SAMPLE_PAYLOAD = {
  schemaVersion: "1.0.0",
  serviceName: "global-b2b2c-agentic-storefront",
  commerceMode: "b2b2c",
  platform: "sitecore-ordercloud",
  protocols: {
    ucp: {
      enabled: true,
      version: "2026-01",
      wellKnownPath: "/.well-known/ucp",
      capabilities: ["discovery", "catalog", "cart", "checkout", "order-status", "b2b-quotes"]
    },
    acp: {
      enabled: true,
      version: "2026-01",
      checkoutSessionEndpoint: "/api/acp/checkout-sessions",
      delegatedPaymentProvider: "stripe-delegated-tokens"
    },
    mcp: {
      enabled: true,
      serverName: "storefront-mcp",
      readOnlyTools: ["search_catalog", "get_variant_availability", "get_b2b_quote"],
      mutatingTools: ["create_checkout_session", "submit_checkout_session"]
    }
  },
  catalog: {
    currencies: ["USD", "EUR", "GBP"],
    locales: ["en-US", "de-DE", "en-GB"],
    identifierType: "sku",
    priceBooks: ["msrp-us", "enterprise-tier-a"],
    realTimeInventory: true
  },
  b2b: {
    accountHierarchy: true,
    contractPricing: true,
    purchaseOrdersEnabled: true,
    approvalWorkflowRequired: true,
    quoteToOrderEnabled: true,
    buyerRoles: ["buyer", "approver", "procurement-admin"]
  },
  checkout: {
    idempotencyKeyRequired: true,
    guestCheckoutAllowed: false,
    paymentTokenization: "delegated-token",
    taxCalculationMode: "external-tax-engine",
    shippingRateMode: "carrier-realtime"
  },
  agenticGuardrails: {
    requireHumanConfirmationForSubmit: true,
    maxAutonomousOrderAmount: 500,
    currency: "USD",
    piiRedactionFields: ["email", "phone", "taxId", "delegatedToken"],
    auditLogRequired: true,
    rateLimitPerMinute: 60
  },
  sampleItems: [
    { sku: "IND-VALVE-400", qty: 2, unitPrice: 145.0, currency: "USD" },
    { sku: "IND-SEAL-KIT-12", qty: 5, unitPrice: 28.5, currency: "USD" }
  ]
};

function hasRawPanLikeDigits(obj) {
  const text = JSON.stringify(obj);
  const matches = text.match(/\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?\b/g);
  return Boolean(matches && matches.length > 0);
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let payload = SAMPLE_PAYLOAD;

  if (fileIdx !== -1 && args[fileIdx + 1]) {
    const absPath = path.resolve(process.cwd(), args[fileIdx + 1]);
    payload = JSON.parse(await readFile(absPath, "utf8"));
  }

  const schemaPath = path.join(repoRoot, "schemas", "commerce-contract.schema.json");
  const schema = JSON.parse(await readFile(schemaPath, "utf8"));
  const requiredTop = schema.required ?? [];
  const missingTop = requiredTop.filter((k) => payload[k] === undefined);

  const validModes = new Set(schema.properties?.commerceMode?.enum ?? []);
  const validTokenModes = new Set(schema.properties?.checkout?.properties?.paymentTokenization?.enum ?? []);

  const protocolSupport = {
    ucp: Boolean(payload?.protocols?.ucp?.enabled),
    acp: Boolean(payload?.protocols?.acp?.enabled),
    mcp: Boolean(payload?.protocols?.mcp?.enabled)
  };

  const pciSafe =
    !hasRawPanLikeDigits(payload) &&
    validTokenModes.has(payload?.checkout?.paymentTokenization) &&
    payload?.checkout?.idempotencyKeyRequired === true &&
    payload?.agenticGuardrails?.requireHumanConfirmationForSubmit === true;

  const itemCount = Array.isArray(payload.sampleItems) ? payload.sampleItems.length : 0;
  const ok =
    missingTop.length === 0 &&
    payload.schemaVersion === "1.0.0" &&
    validModes.has(payload.commerceMode) &&
    protocolSupport.ucp &&
    protocolSupport.acp &&
    pciSafe;

  const output = {
    ok,
    schemaId: schema.$id,
    protocolSupport,
    pciSafe,
    itemCount,
    missingFields: missingTop
  };

  console.log(JSON.stringify(output, null, 2));
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
