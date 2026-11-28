#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_ANALYTICS_GEO = {
  ga4Events: [
    { name: "view_item", requiredKeys: ["currency", "value", "items"], piiClean: true },
    { name: "add_to_cart", requiredKeys: ["currency", "value", "items"], piiClean: true },
    { name: "begin_checkout", requiredKeys: ["currency", "value", "items"], piiClean: true },
    { name: "purchase", requiredKeys: ["transaction_id", "currency", "value", "items"], piiClean: true }
  ],
  experiment: {
    name: "pdp-sticky-quote-cta",
    expectedSplit: [0.5, 0.5],
    observedCounts: [12480, 12540]
  },
  jsonLdGraph: {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": "https://example.com/#org", "name": "Apex Industrial" },
      {
        "@type": "Product",
        "@id": "https://example.com/catalog/valve-400#product",
        "sku": "IND-VALVE-400-SS",
        "offers": { "@type": "Offer", "priceCurrency": "USD", "price": "145.00" }
      }
    ]
  }
};

function chiSquarePValueDf1(chiSq) {
  // Complementary error function approximation for df=1: p = erfc(sqrt(chiSq / 2))
  const x = Math.sqrt(chiSq / 2);
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
    Math.exp(-x * x);
  return Math.max(0, Math.min(1, poly));
}

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let payload = SAMPLE_ANALYTICS_GEO;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    payload = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const events = payload.ga4Events ?? [];
  const eventsVerified = events.filter((e) => e.piiClean && Array.isArray(e.requiredKeys) && e.requiredKeys.length >= 3).length;

  const observed = payload?.experiment?.observedCounts ?? [0, 0];
  const expectedSplit = payload?.experiment?.expectedSplit ?? [0.5, 0.5];
  const total = observed.reduce((a, b) => a + b, 0);
  let chiSq = 0;
  for (let i = 0; i < observed.length; i += 1) {
    const exp = total * (expectedSplit[i] ?? 0.5);
    if (exp > 0) chiSq += ((observed[i] - exp) ** 2) / exp;
  }
  const srmPValue = Number(chiSquarePValueDf1(chiSq).toFixed(4));
  const srmPassed = total > 0 && srmPValue >= 0.01;

  const graph = payload?.jsonLdGraph?.["@graph"] ?? [];
  const types = new Set(graph.map((n) => n["@type"]));
  const jsonLdValid = types.has("Organization") && types.has("Product");

  const ok = eventsVerified >= 4 && srmPassed && jsonLdValid;

  console.log(
    JSON.stringify(
      {
        ok,
        eventsVerified,
        srmPassed,
        srmPValue,
        jsonLdValid
      },
      null,
      2
    )
  );
  if (!ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});
