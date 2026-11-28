---
name: cro-analytics-geo
description: "Audit GA4 and CDP ecommerce event contracts, experimentation Sample Ratio Mismatch (SRM) chi-square health, and 2026 Generative Engine Optimization (GEO) JSON-LD Product and Organization graphs."
---

# CRO Analytics, Experimentation SRM & 2026 GEO Graphs

Ensure revenue telemetry, A/B experimentation statistics, and AI answer-engine visibility (GEO) stay accurate across multi-brand storefronts.

## Analytics & Experimentation Contracts

1. **GA4 / CDP Ecommerce Schema**
   - Enforce typed funnel events (`view_item`, `add_to_cart`, `begin_checkout`, `purchase`) with required `transaction_id`, `currency`, `value`, and `items[].item_id`.
   - Fire purchase conversion events server-side or idempotently once per `orderId` to eliminate duplicate revenue inflation.
   - Strip PII (`email`, `phone`, `street`) before client dataLayer push; hash consented first-party identifiers server-side only.

2. **Experimentation Sample Ratio Mismatch (SRM)**
   - Compute a Pearson chi-square goodness-of-fit test on observed vs. expected traffic splits (`50/50`, `80/20`) within 24 hours of launch.
   - Halt metric interpretation whenever `pValue < 0.01` (indicates edge cache key poisoning, bot filtering skew, or bucketing redirect loss).

3. **2026 GEO + JSON-LD Product & Organization Graphs**
   - Emit linked `@graph` JSON-LD combining `Organization`, `WebSite`, `Product`, `Offer`, and `AggregateRating` with canonical `@id` URIs, `gtin`/`sku`, `priceCurrency`, `availability`, and `hasMerchantReturnPolicy`.
   - Include concise factual spec tables and verifiable citations so LLM shopping engines extract accurate SKU specs without hallucinating pricing.

## Deterministic Verification

Validate GA4 event completeness, SRM chi-square p-value, and JSON-LD `@graph` structure:
```bash
node ./plugins/cross-cutting/dxc-qa-launch-growth/skills/cro-analytics-geo/scripts/validate-analytics-geo.mjs --sample
```
