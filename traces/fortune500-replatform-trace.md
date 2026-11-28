# Enterprise Replatform Trace: Meridian Industrial Group (Anonymized Fortune 500)

> **Profile:** Global B2B2C industrial manufacturer & distributor ($4.8B revenue, 18 locales, 65,000 SKUs, 3,100 B2B contract accounts)
> **Scope:** Legacy monoliths (Sitecore XP / XM 9–10.4 via `sitecore-legacy` / `dxc-sitecore-legacy`, Optimizely CMS 12 + Find via `optimizely-legacy`, Umbraco 13 backoffice portals via `umbraco-legacy`) -> Composable Modern Spine (`atomic-dx` Role + Generation Packs under the **1 Principal FDE + 3 Isolation Boundaries** architecture; see [`../docs/architecture.md`](../docs/architecture.md) and [`../benchmarks/scorecard.html`](../benchmarks/scorecard.html))

## Executive Before / After Comparison

| Dimension | Baseline (Generic LLM, No `atomic-dx` Skills) | With `atomic-dx` Composable Spine (`1 + 3`) |
| :--- | :--- | :--- |
| **RFP -> Atomic Model Handoff** | 3-week manual spreadsheet translation; mismatched field types across teams | 4 hours; single `atomic-content-model.schema.json` contract compiled via `atomic-dx generate` across UX, BA, and Engineering |
| **Stale Legacy API Bleed** | **62%** of generated PRs imported deprecated `Sitecore.Mvc`, `EPiServer.Find`, or AngularJS `App_Plugins` | **0%** legacy bleed; `PreToolUse` / `conflictsWith` guards block opposite-generation APIs deterministically with `--explain` remediation |
| **Agentic Checkout Readiness** | Raw card fields hallucinated in checkout prompts; missing idempotency keys | **100%** UCP + ACP delegated payment tokens (`pciSafe: true`), MCP tool separation, and `@secops-auditor` adversarial sign-off |
| **100k+ URL Cutover Parity** | 412 multi-hop 301 chains and 19 redirect loops discovered post-launch | **0** loops, **0** chains via `@estate-scout` quarantine + `check-redirect-parity.mjs` pre-cutover gate |
| **P95 Storefront LCP / Launch Gate** | 3.4s LCP; 14 WCAG 2.2 AA violations in checkout | **920 ms** edge LCP (Next.js PPR + `cacheTag`), **0** critical/serious WCAG violations (`@independent-reviewer` `PASS`) |

---

## End-to-End Trace Across the `atomic-dx` Spine (`1 Principal FDE + 3 Isolation Boundaries`)

Plan initialization executed via `atomic-dx delegate legacy-eol-modernization --client meridian-industrial --platform sitecore` (paired with `rfp-to-proposal` during presales and `multi-brand-b2b-commerce` for B2B rollout).

### Stage 1: Quarantined RFP & Composable Architecture (`@estate-scout` -> `@principal-fde`)
- **Input:** 94-page RFP spanning North American B2B dealer portals, EMEA multi-currency D2C storefronts, and regional distributor microsites.
- **Isolation Flow:** **`@estate-scout`** (`context-quarantine`) ingested the raw RFP and legacy estate snapshots outside the main context loop, emitting a compact JSON discovery dossier without context bloat. **`@principal-fde`** (`main-loop`) loaded `dxc-strategy-presales` (`rfp-discovery-synthesizer`, `dxc-platform-selector`) to classify workloads into:
  - Core D2C + B2B Flagship: **SitecoreAI / XM Cloud (`sitecore` modern pack)** + **OrderCloud**
  - Regional Search-Heavy Brand Sites: **Optimizely CMS 13 + Optimizely Graph (`optimizely` modern pack)**
  - Dealer Support & Warranty Portals: **Umbraco 17 Bellissima (`umbraco` modern pack)**
- **Human Approval Gate:** Confirmed 3-year DXP + cloud TCO assumptions and OneWeb multi-brand tenant topology before schema authoring.

### Stage 2: Canonical Atomic Schema & Cross-DXP Codegen (`@principal-fde` + `atomic-dx generate`)
- **Artifact:** `atomic-content-model.json` validated against `schemas/atomic-content-model.schema.json`.
- **Trace:** Inside the lossless `main-loop`, **`@principal-fde`** loaded `dxc-ux-design-systems` (`atomic-design-to-schema`, `wcag-inclusive-design`) to define 14 vendor-neutral entities (`atom/price-badge`, `molecule/sku-tier-table`, `organism/product-spec-accordion`, `template/b2b-pdp`) with explicit WCAG 2.2 AA ARIA contracts and `platformHints`.
- **Deterministic Compilation:** Running `atomic-dx generate --model atomic-content-model.json --out ./generated --target all` emitted synchronized starter modules for SitecoreAI Content SDK 1.x (RSC TSX + SCS), Optimizely CMS 13 `.NET 10` (C# `[ContentType]` + Graph fragments), Umbraco 17 LTS (uSync v17 XML + Bellissima Lit elements), and Gherkin QA stubs from a single source of truth.

### Stage 3: Gherkin Acceptance Stories (`@principal-fde` -> `dxc-ba-delivery`)
- **Artifact:** Executable Gherkin feature specs bound directly to Atomic entity IDs and `qaAcceptanceCriteria`.
- **Trace:** Progressively loading `dxc-ba-delivery` (`dxc-story-ac-craft`, `exec-steerco-raid`), **`@principal-fde`** generated stories carrying deterministic verification hooks—e.g., *"Given a B2B buyer with `b2b-tier-a` pricing, when quantity >= 50, then unit price resolves to `$119.00` via `catalog-pricing-feed-audit`."*

### Stage 4: Estate Isolation, Legacy Inventory & Clean-Room Platform Build (`@estate-scout` + `@secops-auditor` + `@principal-fde`)
- **Before (Hallucination Cliff):** Without generation separation, coding agents routinely mixed Sitecore XP `net48` `Sitecore.Mvc` controllers into XM Cloud PRs, emitted `EPiServer.Find` queries against Optimizely CMS 13 SaaS Graph, and scaffolded AngularJS `package.manifest` files inside Umbraco 17 projects.
- **With `atomic-dx`:**
  - **`@estate-scout` (`context-quarantine`):** Ran `atomic-dx detect` across target solutions to classify TFMs (`net10.0` vs `net48`/`net8.0`), routing legacy XP 10.4 estates into `sitecore-legacy` (`dxc-sitecore-legacy`), legacy CMS 12 estates into `optimizely-legacy` (`dxc-optimizely-legacy`), and legacy Umbraco 13 estates into `umbraco-legacy` (`dxc-umbraco-legacy`), while inventorying Helix/MVC renderings, `EPiServer.Find` indices, and `App_Plugins`.
  - **`@secops-auditor` (`adversarial-security`):** Verified `atomic-dx init-client` workspaces (`.atomic-dx.json` with `strictClientIsolation: true`, `.agents/plugins.json`, `AGENTS.md`) and `atomic-secops` `PreToolUse` hooks blocking sibling-client traversal and raw secret/PAN access.
  - **`@principal-fde` (`main-loop`) & Anti-Legacy Hook Trace:** Executed parallel clean-room target builds (`dxc-sitecore`, `dxc-optimizely`, `dxc-umbraco`) and resumable ETL (`dxc-migration-data`). When a prompt attempted to suggest an AngularJS `App_Plugins` controller during an Umbraco 17 Bellissima property-editor task, `guard-modern-umbraco.mjs` intercepted the stale pattern with structured `--explain` JSON and redirected immediately to Lit Web Components (`UmbLitElement`) + `umbraco-package.json`.
  - **ETL & 301 Parity:** `dxc-migration-data` ran resumable SHA-256 DAM deduplication across 78,370 items (`99.98%` parity, `0` unresolved media links) and verified `118,400` 301 redirect rules (`0` loops, `0` chains).

### Stage 5: Agentic Checkout, Storefront & Adversarial PCI Gate (`@principal-fde` -> `@secops-auditor`)
- **Trace:**
  - **`@principal-fde`** loaded `dxc-agentic-commerce` (`agentic-checkout-ucp-acp`, `composable-commerce-mesh`, `catalog-pricing-feed-audit`) to generate the `commerce-contract.schema.json`-compliant gateway:
    - `/.well-known/ucp` advertising `discovery`, `catalog`, `cart`, `checkout`, and `b2b-quotes`
    - `/api/acp/checkout-sessions` enforcing `Idempotency-Key`, Stripe/Adyen `delegated-token` exchange (zero raw PANs), and Avalara 400 ms tax fallback
    - `storefront-mcp` server splitting `readOnlyTools` from `mutatingTools` with `requireHumanConfirmationForSubmit: true`
  - **`@principal-fde`** then loaded `dxc-composable-fe` (`dxc-edge-storefront`, `atomic-ui-craft`) to build the Next.js App Router PPR shell (`lcpBudgetMs: 920`, `firstLoadJsKb: 128`) with HMAC-signed `cacheTag` invalidation and semantic CSS tokens (`tabular-nums` on B2B price tiers).
  - **`@secops-auditor`** (`adversarial-security`) ran `check-egress-hygiene.mjs` and verified zero raw PANs, valid PSP delegated tokenization, and strict tenant isolation prior to launch gating.

### Stage 6: Independent Peak Launch Gate & Eval Scorecard (`@independent-reviewer`)
- **Trace:** Before DNS cutover, **`@independent-reviewer`** (`independent-review`) executed fresh-eyes verification with zero confirmation bias:
  1. `run-launch-gate.mjs`: E2E guest/B2B-PO/ACP checkout passed, `0` critical/serious WCAG 2.2 AA issues, `3.5x` peak Black Friday load headroom verified, and HSTS + nonce CSP + GDPR consent gating confirmed (`verdict: PASS`).
  2. `validate-analytics-geo.mjs`: GA4 purchase idempotency verified, A/B checkout test SRM check passed (`p = 0.704`), and 2026 GEO JSON-LD `@graph` (`Organization` + `Product` + `Offer`) validated.
  3. `launch-eval-scorecard`: Captured regression tasks into `evals/tasks.json` and published results to [`../benchmarks/scorecard.json`](../benchmarks/scorecard.json) and [`../benchmarks/scorecard.html`](../benchmarks/scorecard.html) (`Trigger F1 = 100.0%`, `0` collisions, `0` drift flags).
- **Human Approval Gate:** Operator authorized production DNS cutover (`TTL <= 60s`) after verifying `PASS` verdict, `0` redirect loops, and tested rollback.

---

## Further Reading

- [Architecture Deep-Dive (`../docs/architecture.md`)](../docs/architecture.md)
- [Executive Overview (`../docs/executive-overview.md`)](../docs/executive-overview.md)
- [Complete Reference Catalog (`../docs/catalog.md`)](../docs/catalog.md)
- [Interactive 4-Tab Benchmark & Execution Scorecard (`../benchmarks/scorecard.html`)](../benchmarks/scorecard.html)
