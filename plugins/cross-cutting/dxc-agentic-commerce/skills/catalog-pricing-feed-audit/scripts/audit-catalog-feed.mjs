#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";

const SAMPLE_FEED = {
  generatedAt: "2026-11-28T17:00:00Z",
  maxInventoryAgeSeconds: 300,
  products: [
    {
      parentId: "PROD-VALVE-400",
      variants: [
        { sku: "IND-VALVE-400-SS", optionKey: "316SS-2IN", availableQty: 140, ageSeconds: 45 },
        { sku: "IND-VALVE-400-BR", optionKey: "BRASS-2IN", availableQty: 62, ageSeconds: 110 }
      ],
      priceTiers: [
        { priceBook: "b2b-tier-a", minQty: 1, unitPrice: 145.0, currency: "USD" },
        { priceBook: "b2b-tier-a", minQty: 10, unitPrice: 132.5, currency: "USD" },
        { priceBook: "b2b-tier-a", minQty: 50, unitPrice: 119.0, currency: "USD" }
      ]
    },
    {
      parentId: "PROD-SEAL-KIT",
      variants: [
        { sku: "IND-SEAL-KIT-12", optionKey: "VITON-12PK", availableQty: 520, ageSeconds: 90 }
      ],
      priceTiers: [
        { priceBook: "b2b-tier-a", minQty: 1, unitPrice: 28.5, currency: "USD" },
        { priceBook: "b2b-tier-a", minQty: 25, unitPrice: 24.0, currency: "USD" }
      ]
    }
  ]
};

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  let feed = SAMPLE_FEED;
  if (fileIdx !== -1 && args[fileIdx + 1]) {
    feed = JSON.parse(await readFile(path.resolve(process.cwd(), args[fileIdx + 1]), "utf8"));
  }

  const maxAge = Number(feed.maxInventoryAgeSeconds ?? 300);
  let variantCount = 0;
  let tierCount = 0;
  let staleInventoryCount = 0;
  let tierErrors = 0;
  const seenSkus = new Set();
  let duplicateSkus = 0;

  for (const product of feed.products ?? []) {
    const seenOptions = new Set();
    for (const v of product.variants ?? []) {
      variantCount += 1;
      if (seenSkus.has(v.sku)) duplicateSkus += 1;
      seenSkus.add(v.sku);
      if (seenOptions.has(v.optionKey)) duplicateSkus += 1;
      seenOptions.add(v.optionKey);
      if (Number(v.ageSeconds ?? 0) > maxAge) staleInventoryCount += 1;
    }
    const tiers = [...(product.priceTiers ?? [])].sort((a, b) => a.minQty - b.minQty);
    tierCount += tiers.length;
    for (let i = 1; i < tiers.length; i += 1) {
      if (tiers[i].minQty <= tiers[i - 1].minQty || tiers[i].unitPrice > tiers[i - 1].unitPrice) {
        tierErrors += 1;
      }
    }
  }

  const skuCount = feed.products?.length ?? 0;
  const ok = skuCount > 0 && variantCount > 0 && duplicateSkus === 0 && staleInventoryCount === 0 && tierErrors === 0;

  console.log(
    JSON.stringify(
      {
        ok,
        skuCount,
        variantCount,
        tierCount,
        staleInventoryCount,
        tierErrors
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
