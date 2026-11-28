---
name: cro-analytics-geo
description: "Audit GA4 and CDP ecommerce event contracts, experimentation Sample Ratio Mismatch (SRM) chi-square health, and 2026 Generative Engine Optimization (GEO) JSON-LD Product and Organization graphs."
---

# CRO Analytics, Experimentation SRM & 2026 AEO/GEO Graphs

Ensure revenue telemetry, A/B experimentation statistics, AI answer-engine visibility (**AEO + GEO Boost**), and post-launch **Value Realization** loops stay accurate across multi-brand storefronts.

## Analytics & Experimentation Contracts

1. **GA4 / CDP Ecommerce Schema**
   - Enforce typed funnel events (`view_item`, `add_to_cart`, `begin_checkout`, `purchase`) with required `transaction_id`, `currency`, `value`, and `items[].item_id`.
   - Fire purchase conversion events server-side or idempotently once per `orderId` to eliminate duplicate revenue inflation across thank-you page reloads.
   - Strip PII (`email`, `phone`, `street`) before client `dataLayer` pushes; hash consented first-party identifiers server-side only.
2. **Experimentation Sample Ratio Mismatch (SRM)**
   - Compute a Pearson chi-square goodness-of-fit test on observed vs. expected traffic splits (`50/50`, `80/20`) within 24 hours of experiment launch.
   - Halt metric interpretation whenever `pValue < 0.01` (indicates edge cache key poisoning, bot filtering skew, or client-side bucketing redirect loss).

## 2026 AEO (Answer Engine Optimization) + GEO Boost

1. **Linked `@graph` JSON-LD Contracts**:
   - Emit linked `@graph` JSON-LD combining `Organization`, `WebSite`, `Product`, `Offer`, `AggregateRating`, `FAQPage`, and `HowTo` with canonical `@id` URIs, `gtin`/`sku`, `priceCurrency`, `availability`, and `hasMerchantReturnPolicy`.
   - Render server-side from published CMS/commerce fields only (never preview drafts) and escape `<` as `\u003c` inside `<script type="application/ld+json">`.
2. **`llms.txt` Machine-Readable Specifications**:
   - Publish a canonical `/llms.txt` index linking clean Markdown product/API/support specifications, SKU comparison tables, and warranty/return policies so answer engines retrieve deterministic facts without HTML boilerplate noise.
3. **Semantic Chunking & Citation Tracking**:
   - Structure category, buying-guide, and technical spec pages as self-contained 120–300 word semantic chunks with explicit entity nouns, verifiable unit tables, and direct Q&A headings (`FAQPage` / `HowTo` parity).
   - Instrument AI citation & referral share-of-voice tracking (outbound UTM/referrer segmentation + periodic prompt-grounded citation audits) alongside organic search metrics.

## Value Realization Post-Launch KPI Loops

- Establish 30 / 60 / 90-day post-launch Value Realization cadences connecting SRM-verified A/B winners, checkout funnel conversion (`view_item` -> `purchase`), Core Web Vitals (`LCP` / `INP`), and AEO/GEO citation velocity back into prioritized CRO and content roadmaps.
- Flag regression alerts when checkout conversion drops > 3% post-deploy or SRM `pValue < 0.01` triggers.

## Deterministic Verification

Validate GA4 event completeness, SRM chi-square p-value, and JSON-LD `@graph` structure:

```bash
node ./plugins/cross-cutting/dxc-qa-launch-growth/skills/cro-analytics-geo/scripts/validate-analytics-geo.mjs --sample
```
