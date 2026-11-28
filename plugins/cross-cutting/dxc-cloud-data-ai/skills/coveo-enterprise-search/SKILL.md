---
name: coveo-enterprise-search
description: "Configure Coveo AI Search and Relevance query pipelines, commerce merchandising rules, ML query suggestions, and Atomic or Headless SDK integration across Sitecore, Optimizely, and Umbraco."
---

# Coveo Enterprise AI Search & Merchandising (`coveo-enterprise-search`)

Implement **Coveo AI Search & Relevance** pipelines, ML query suggestions, B2B/B2C commerce merchandising rules, and **Atomic / Headless SDK** storefront integrations for headless DXP architectures.

## When to Use

- Designing Coveo Query Pipelines with Automatic Relevance Tuning (ART), ML Query Suggestions (QS), and Relevance Generative Answering (RGA).
- Configuring commerce merchandising rules (margin boost, stock-out demotion, Buyer Group catalog filtering, seasonal campaigns, dynamic facet ordering).
- Integrating `@coveo/atomic` or `@coveo/headless` engines into Sitecore Content SDK, Optimizely CMS 13 / Graph, or Umbraco 17 Delivery API storefronts.
- Auditing search token minting, security-trimmed indexing permissions, and `coveo.analytics` click-to-cart telemetry.

## 4-Stage Coveo Search & Commerce Workflow

1. **Server-Side Search Token Minting & Security Trimming**
   - Store `COVEO_API_KEY` exclusively in server-side secret vaults; mint short-lived (`<= 3600s`) Coveo Search Tokens from your BFF/middleware containing `userIds`, `searchHub`, `pipeline`, and B2B `buyerGroup` filter expressions.
   - Enable late-binding security identities on private knowledge bases, ERP specs, and contract catalogs so unauthenticated or non-entitled users never see restricted SKUs or docs.
2. **Query Pipelines & ML Relevance Models**
   - Separate pipelines by `searchHub` (`storefront-pdp-search`, `b2b-catalog`, `support-kb`) and attach **ART**, **Query Suggestions**, **Dynamic Navigation Experience (DNE)**, and **Semantic Encoder** models.
   - Maintain a deterministic fallback ranking rule when ML models are warming up on low-traffic locales so zero-result rates remain below `2%`.
3. **Commerce Merchandising & Facet Governance**
   - Define explicit ranking expressions (`QRE`) to demote `inStock == false` items, boost high-margin/contract SKUs, and pin curated seasonal hero products within bounded slots.
   - Scope `Facet` and `CategoryFacet` payloads to active catalog hierarchies and suppress noisy zero-count facet values.
4. **Atomic / Headless SDK & Analytics Verification**
   - Bind `@coveo/headless` (`buildSearchEngine` / `buildCommerceEngine`) or `@coveo/atomic` components to `coveo.analytics` events (`searchboxSubmit`, `documentOpen`, `ec.productClick`, `ec.addToCart`, `ec.purchase`) so ML models continuously self-tune.
   - Verify pipeline contracts with:
     `node ./plugins/cross-cutting/dxc-cloud-data-ai/skills/coveo-enterprise-search/scripts/check-coveo-pipeline.mjs --sample`

## AX Self-Correction & Failure Recovery

- **`COVEO_API_KEY_EXPOSED_CLIENT`**: Raw `COVEO_API_KEY` or `xx...` admin key referenced in client bundle env (`NEXT_PUBLIC_`). Move key to server BFF and issue short-lived Search Tokens via `/api/coveo/token`.
- **`SECURITY_TRIMMING_DISABLED`**: Private index source lacks `userIds` / entitlement group filtering. Enforce server-injected `aq` filter and source permission sets.
- **`MERCHANDISING_OOS_LEAK`**: Out-of-stock SKUs rank above in-stock products due to missing negative QRE. Add `inStock == false` demotion expression (`-500`) and verify `zeroResultRatePct < 2.0`.

## Guardrails

- Require explicit human operator approval before publishing production Coveo Query Pipeline edits or modifying live merchandising weights.
- Never log user search tokens or private B2B pricing entitlements in client analytics payloads.
