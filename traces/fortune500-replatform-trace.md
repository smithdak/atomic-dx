# Enterprise Replatform Trace: Meridian Industrial Group (Anonymized Fortune 500)

> **Profile:** Global B2B2C industrial manufacturer & distributor ($4.8B revenue, 18 locales, 65,000 SKUs, 3,100 B2B contract accounts)
> **Scope:** Legacy monoliths (Sitecore XP / XM 9–10.4 via `sitecore-legacy` / `dxc-sitecore-legacy`, Optimizely CMS 12 + Find via `optimizely-legacy`, Umbraco 13 backoffice portals via `umbraco-legacy`) -> Composable Modern Spine (`atomic-dx` Role + Generation Packs)

## Executive Before / After Comparison

| Dimension | Baseline (Generic LLM, No `atomic-dx` Skills) | With `atomic-dx` Composable Spine |
| :--- | :--- | :--- |
| **RFP -> Atomic Model Handoff** | 3-week manual spreadsheet translation; mismatched field types across teams | 4 hours; single `atomic-content-model.schema.json` contract shared across UX, BA, and Engineering |
| **Stale Legacy API Bleed** | **62%** of generated PRs imported deprecated `Sitecore.Mvc`, `EPiServer.Find`, or AngularJS `App_Plugins` | **0%** legacy bleed; PreToolUse / compile guards block opposite-generation APIs deterministically |
| **Agentic Checkout Readiness** | Raw card fields hallucinated in checkout prompts; missing idempotency keys | **100%** UCP + ACP delegated payment tokens (`pciSafe: true`), MCP tool separation, human approval gate |
| **100k+ URL Cutover Parity** | 412 multi-hop 301 chains and 19 redirect loops discovered post-launch | **0** loops, **0** chains via `check-redirect-parity.mjs` pre-cutover gate |
| **P95 Storefront LCP / Launch Gate** | 3.4s LCP; 14 WCAG 2.2 AA violations in checkout | **920 ms** edge LCP (Next.js PPR + `cacheTag`), **0** critical/serious WCAG violations |

---

## End-to-End Trace Across the `atomic-dx` Spine

### Stage 1: RFP & Composable Architecture (`dxc-strategy-presales`)
- **Input:** 94-page RFP spanning North American B2B dealer portals, EMEA multi-currency D2C storefronts, and regional distributor microsites.
- **Before:** Solution architects spent days reconciling terminology ("Product Hero", "SKU Card", "Spec Matrix") differently for Sitecore, Optimizely, and Umbraco tracks.
- **With `atomic-dx`:** `dxc-strategy-presales` generated a bounded-context capability map classifying workloads into:
  - Core D2C + B2B Flagship: **SitecoreAI / XM Cloud (`sitecore` modern pack)** + **OrderCloud**
  - Regional Search-Heavy Brand Sites: **Optimizely CMS 13 + Optimizely Graph (`optimizely` modern pack)**
  - Dealer Support & Warranty Portals: **Umbraco 17 Bellissima (`umbraco` modern pack)**

### Stage 2: Canonical Atomic Schema (`dxc-ux-design-systems`)
- **Artifact:** `atomic-content-model.json` validated against `schemas/atomic-content-model.schema.json`.
- **Trace:** Defined 14 vendor-neutral entities (`atom/price-badge`, `molecule/sku-tier-table`, `organism/product-spec-accordion`, `template/b2b-pdp`) with explicit WCAG 2.2 AA ARIA contracts and `platformHints` for Sitecore, Optimizely, and Umbraco without locking UX tokens to any single CMS.

### Stage 3: Gherkin Acceptance Stories (`dxc-ba-delivery`)
- **Artifact:** Executable Gherkin feature specs bound directly to Atomic entity IDs and `qaAcceptanceCriteria`.
- **Trace:** Every story carried deterministic verification hooks—e.g., *"Given a B2B buyer with `b2b-tier-a` pricing, when quantity >= 50, then unit price resolves to `$119.00` via `catalog-pricing-feed-audit`."*

### Stage 4: Platform Implementation & Anti-Legacy Hook (`dxc-sitecore` / `dxc-optimizely` / `dxc-umbraco`)
- **Before (Hallucination Cliff):** Without generation separation, coding agents routinely mixed Sitecore XP `net48` `Sitecore.Mvc` controllers into XM Cloud PRs, emitted `EPiServer.Find` queries against Optimizely CMS 13 SaaS Graph, and scaffolded AngularJS `package.manifest` files inside Umbraco 17 projects.
- **With `atomic-dx`:**
  - `atomic-dx detect` identified target project TFMs (`net10.0` vs `net48`/`net8.0`), classifying legacy XP 10.4 estates into `sitecore-legacy` (`dxc-sitecore-legacy`) and greenfield targets into strict modern Role Packs (`sitecore`, `optimizely`, `umbraco`) with mutual `conflictsWith` guards.
  - **Anti-Legacy Hook Trace:** When an agent attempted to suggest an AngularJS `App_Plugins` controller during an Umbraco 17 Bellissima property-editor task, the plugin rule + hook intercepted the stale pattern and redirected immediately to Lit Web Components + `umbraco-package.json`.
  - Meanwhile, `dxc-migration-data` ran resumable SHA-256 DAM deduplication and ETL across 78,370 items (`99.98%` parity, `0` unresolved media links) and verified `118,400` 301 redirect rules (`0` loops, `0` chains).

### Stage 5: Agentic Checkout & Storefront (`dxc-agentic-commerce` + `dxc-composable-fe`)
- **Trace:**
  - `dxc-agentic-commerce` generated the `commerce-contract.schema.json`-compliant gateway:
    - `/.well-known/ucp` advertising `discovery`, `catalog`, `cart`, `checkout`, and `b2b-quotes`
    - `/api/acp/checkout-sessions` enforcing `Idempotency-Key`, Stripe/Adyen `delegated-token` exchange (zero raw PANs), and Avalara 400 ms tax fallback
    - `storefront-mcp` server splitting `readOnlyTools` from `mutatingTools` with `requireHumanConfirmationForSubmit: true`
  - `dxc-composable-fe` implemented the Next.js App Router PPR shell (`lcpBudgetMs: 920`, `firstLoadJsKb: 128`) with HMAC-signed `cacheTag` invalidation and semantic CSS design tokens (`tabular-nums` on B2B price tiers).

### Stage 6: Peak Launch Gate & Scorecard (`dxc-qa-launch-growth`)
- **Trace:** Before DNS cutover, `dxc-qa-launch-growth` ran:
  1. `run-launch-gate.mjs`: E2E guest/B2B-PO/ACP checkout passed, `0` critical/serious WCAG 2.2 AA issues, `3.5x` peak Black Friday load headroom verified, HSTS + nonce CSP + GDPR consent gating confirmed.
  2. `validate-analytics-geo.mjs`: GA4 purchase idempotency verified, A/B checkout test SRM check passed (`p = 0.704`), and 2026 GEO JSON-LD `@graph` (`Organization` + `Product` + `Offer`) validated.
  3. `launch-eval-scorecard`: Captured all regression tasks into `evals/tasks.json` and published results to `benchmarks/scorecard.json` + `benchmarks/scorecard.html` (`Trigger F1 >= 0.98`, `0` drift flags).
