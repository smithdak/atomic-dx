# `atomic-dx` Complete Reference Catalog

Grounded directly in [`registry.json`](../registry.json), [`packs.json`](../packs.json), [`playbooks/`](../playbooks/rfp-to-proposal.json), and [`packages/mcp-server/`](../packages/mcp-server/package.json). Every plugin ID, skill ID, pack ID, playbook ID, MCP tool/resource, and manifest path below reflects the compiled canonical catalog.

---

## 1. The 4 Frontier Agents (`1 + 3` Skills-First Architecture)

Instead of a 17-persona org chart, `atomic-dx` runs one lossless primary loop (**`@principal-fde`**) paired with **3 strict structural isolation boundaries**:

| Agent ID | Plugin | Isolation Boundary | Tool Access | Core Responsibility | Definition |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `principal-fde` | `atomic-core` | `main-loop` | `read_file`, `write_file`, `edit_file`, `run_command` | Owns client engagements end-to-end; progressively loads 2–3 skills per phase from all 49 skills; drives `@atomic-dx/mcp-server` and human approval gates. | [`principal-fde.md`](../plugins/core/atomic-core/agents/principal-fde.md) |
| `estate-scout` | `dxc-migration-data` | `context-quarantine` | `read_file`, `run_command` (read-only) | Quarantines legacy Sitecore XP, Optimizely 11–12, Umbraco 8–13 estates, 100k+ URL crawls, and dense RFPs outside the main loop; returns compact JSON dossiers. | [`estate-scout.md`](../plugins/cross-cutting/dxc-migration-data/agents/estate-scout.md) |
| `secops-auditor` | `atomic-secops` | `adversarial-security` | `read_file`, `run_command` (read-only) | Adversarial verification of `.atomic-dx.json` client isolation, PCI/PII zero-PAN egress, Toxic-Flow capability trifectas, and UCP/ACP payment guardrails. | [`secops-auditor.md`](../plugins/core/atomic-secops/agents/secops-auditor.md) |
| `independent-reviewer` | `dxc-qa-launch-growth` | `independent-review` | `read_file`, `run_command` (read-only) | Fresh-eyes principal critic for modern/legacy DXP compliance, PRs, WCAG 2.2 AA, AEO/GEO, CWV, 301 parity, and launch readiness (`PASS` / `CONDITIONAL` / `BLOCK`). | [`independent-reviewer.md`](../plugins/cross-cutting/dxc-qa-launch-growth/agents/independent-reviewer.md) |

---

## 2. All 17 Modular Skill Plugins & 49 Progressive Skills

### Summary Table

| Tier | Plugin ID | Platform / Gen | Skills (49) | Hooks | Agent | Manifest |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| **Core & SecOps** | `atomic-core` | `universal` / `universal` | 3 | 0 | `principal-fde` | [`plugin.canonical.json`](../plugins/core/atomic-core/plugin.canonical.json) |
| **Core & SecOps** | `atomic-secops` | `universal` / `universal` | 3 | 1 | `secops-auditor` | [`plugin.canonical.json`](../plugins/core/atomic-secops/plugin.canonical.json) |
| **Team Lifecycle** | `dxc-strategy-presales` | `universal` / `universal` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/team/dxc-strategy-presales/plugin.canonical.json) |
| **Team Lifecycle** | `dxc-ux-design-systems` | `universal` / `universal` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/team/dxc-ux-design-systems/plugin.canonical.json) |
| **Team Lifecycle** | `dxc-ba-delivery` | `universal` / `universal` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/team/dxc-ba-delivery/plugin.canonical.json) |
| **Platforms (Modern)** | `dxc-sitecore` | `sitecore` / `modern` | 3 | 1 | — | [`plugin.canonical.json`](../plugins/platforms/sitecore/dxc-sitecore/plugin.canonical.json) |
| **Platforms (Modern)** | `dxc-optimizely` | `optimizely` / `modern` | 3 | 1 | — | [`plugin.canonical.json`](../plugins/platforms/optimizely/dxc-optimizely/plugin.canonical.json) |
| **Platforms (Modern)** | `dxc-umbraco` | `umbraco` / `modern` | 3 | 1 | — | [`plugin.canonical.json`](../plugins/platforms/umbraco/dxc-umbraco/plugin.canonical.json) |
| **Platforms (Legacy)** | `dxc-sitecore-legacy` | `sitecore` / `legacy` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/platforms/sitecore/dxc-sitecore-legacy/plugin.canonical.json) |
| **Platforms (Legacy)** | `dxc-optimizely-legacy` | `optimizely` / `legacy` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/platforms/optimizely/dxc-optimizely-legacy/plugin.canonical.json) |
| **Platforms (Legacy)** | `dxc-umbraco-legacy` | `umbraco` / `legacy` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/platforms/umbraco/dxc-umbraco-legacy/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-agentic-commerce` | `universal` / `modern` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-agentic-commerce/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-composable-fe` | `universal` / `modern` | 2 | 0 | — | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-composable-fe/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-migration-data` | `universal` / `universal` | 2 | 0 | `estate-scout` | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-migration-data/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-qa-launch-growth` | `universal` / `universal` | 3 | 0 | `independent-reviewer` | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-qa-launch-growth/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-cloud-data-ai` | `universal` / `modern` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-cloud-data-ai/plugin.canonical.json) |
| **Cross-Cutting** | `dxc-managed-ops` | `universal` / `universal` | 3 | 0 | — | [`plugin.canonical.json`](../plugins/cross-cutting/dxc-managed-ops/plugin.canonical.json) |

### Tier-by-Tier Skill Index

<details>
<summary><strong>Tier 1: Core &amp; SecOps (2 plugins, 6 skills, 1 PreToolUse hook)</strong></summary>

- **`atomic-core`** — [`plugins/core/atomic-core/plugin.canonical.json`](../plugins/core/atomic-core/plugin.canonical.json)
  - `skill-author-eval`: Author modular AAIF skills with SkillsBench token budgets, distinct BM25 trigger descriptions, and deterministic Node eval verifiers.
  - `multi-runtime-compiler`: Validate `plugin.canonical.json` manifests and compile single-source plugins into `skills-sh`, `antigravity`, `claude-code`, `cursor`, `codex`, and `gemini-cli`.
  - `skillshift-drift-audit`: Evaluate SkillShift pass@1 uplift deltas across frontier models and flag stagnant skills (`< +2pp` delta).
- **`atomic-secops`** — [`plugins/core/atomic-secops/plugin.canonical.json`](../plugins/core/atomic-secops/plugin.canonical.json)
  - `client-isolation-guard`: PreToolUse hook blocking `.env*`, `.ssh`, `id_rsa`, AWS credentials, cross-client sibling paths, and raw PANs.
  - `toxic-skills-auditor`: Audit plugins for Toxic-Flow capability trifectas, instruction-override injection vectors, stealth Unicode, and non-portable hooks.
  - `pci-pii-egress-check`: Verify PCI DSS and GDPR/PII compliance across agent payloads, enforcing delegated payment tokens over raw card numbers.

</details>

<details>
<summary><strong>Tier 2: Team Lifecycle — Strategy, UX &amp; BA Delivery (3 plugins, 9 skills)</strong></summary>

- **`dxc-strategy-presales`** — [`plugins/team/dxc-strategy-presales/plugin.canonical.json`](../plugins/team/dxc-strategy-presales/plugin.canonical.json)
  - `rfp-discovery-synthesizer`: Synthesize enterprise RFP transcripts and interviews into structured `discovery-brief.json`, capability maps, and risk registers.
  - `dxc-platform-selector`: Score DXP and commerce options across SitecoreAI + OrderCloud, Optimizely CMS 13 + Commerce, Umbraco 17 LTS, and EOL roadmaps.
  - `sow-sizing-estimator`: Inspect codebase footprints and estimate SOW workstreams, complexity tiers, staffing, and phased timelines deterministically.
- **`dxc-ux-design-systems`** — [`plugins/team/dxc-ux-design-systems/plugin.canonical.json`](../plugins/team/dxc-ux-design-systems/plugin.canonical.json)
  - `atomic-design-to-schema`: Translate Figma design systems (atoms, molecules, organisms, templates, pages) into validated `atomic-content-model.schema.json` contracts.
  - `ux-ia-checkout-teardown`: Audit multi-brand navigation IA, faceted PLP discovery, and guest/B2B checkout funnel friction.
  - `wcag-inclusive-design`: Specify WCAG 2.2 Level AA requirements, keyboard focus order, ARIA live regions, contrast tokens, and inclusive error recovery.
- **`dxc-ba-delivery`** — [`plugins/team/dxc-ba-delivery/plugin.canonical.json`](../plugins/team/dxc-ba-delivery/plugin.canonical.json)
  - `dxc-story-ac-craft`: Craft INVEST user stories with testable Given-When-Then Gherkin acceptance criteria, Atomic schema links, and NFR bounds.
  - `exec-steerco-raid`: Produce Steering Committee status packs and RAID logs with RAG thresholds, owners, and escalation dates.
  - `uat-cutover-orchestrator`: Orchestrate UAT sign-off gates, go-live cutover runbooks, DNS/CDN TTL lowering, smoke checks, and deterministic rollback triggers.

</details>

<details>
<summary><strong>Tier 3: Modern Platform Packs — Sitecore, Optimizely, Umbraco (3 plugins, 9 skills, 3 PreToolUse hooks)</strong></summary>

- **`dxc-sitecore`** (conflicts with `dxc-sitecore-legacy`) — [`plugins/platforms/sitecore/dxc-sitecore/plugin.canonical.json`](../plugins/platforms/sitecore/dxc-sitecore/plugin.canonical.json)
  - `sitecore-content-sdk-arch`: SitecoreAI and XM Cloud architecture using `@sitecore-content-sdk/nextjs` 1.x+, Next.js App Router, Experience Edge, CLI serialization, multisite, and JSON-LD.
  - `sitecore-ordercloud-b2b`: OrderCloud headless B2B/B2C commerce with Buyer Groups, Product Collections, `OrderEditAfterSubmit`/`OrderAdmin` role enforcement, and ERP/OMS webhooks.
  - `sitecore-mcp-orchestrator`: Safe workflows over Sitecore Developer MCP (`sc-developer`) and Marketer MCP (`sc-marketer`) with mandatory referrer checks before deletion.
  - Hook: `guard-modern-sitecore.mjs` (`PreToolUse` blocking `@sitecore-jss`, `Sitecore.Mvc`, `Glass.Mapper`).
- **`dxc-optimizely`** (conflicts with `dxc-optimizely-legacy`) — [`plugins/platforms/optimizely/dxc-optimizely/plugin.canonical.json`](../plugins/platforms/optimizely/dxc-optimizely/plugin.canonical.json)
  - `optimizely-cms13-graph-arch`: Optimizely CMS 13 (`.NET 10`) and SaaS CMS architecture with Visual Builder, mandatory Optimizely Graph, Opti ID, CMA/GraphQL SDK, and official SaaS MCP.
  - `optimizely-commerce-15-configured`: Commerce Connect 15 (`.NET 10` `IPaymentProcessor`, `IShipmentProcessor`, `System.Text.Json`, zero card storage) and Configured Commerce (`.NET 10` LTS, Spire pnpm, BNPL).
  - `optimizely-mark-experimentation-geo`: Optimizely Mark AI orchestration, Feature Experimentation flag rollouts, and 2026 GEO for Graph-backed content.
  - Hook: `guard-modern-optimizely.mjs` (`PreToolUse` blocking `EPiServer.Find`, `BinaryFormatter`, `Newtonsoft.Json` order workflows, and direct card storage).
- **`dxc-umbraco`** (conflicts with `dxc-umbraco-legacy`) — [`plugins/platforms/umbraco/dxc-umbraco/plugin.canonical.json`](../plugins/platforms/umbraco/dxc-umbraco/plugin.canonical.json)
  - `umbraco-17-lts-compose`: Umbraco 17 LTS (`.NET 10`) & 18 STS architecture, Content Delivery API, load balancing, UTC dates, uSync/Deploy CI, Umbraco Compose GraphQL, and `@umbraco-cms/mcp-hosted`.
  - `umbraco-bellissima-commerce`: Bellissima backoffice extensions (`umbraco-package.json`, TypeScript + Lit Web Components, Management API) and Umbraco Commerce 17.3+/18.1+ store isolation.
  - `umbraco-mcp-chaining-ops`: Building and chaining Umbraco Base MCP SDK tools with `@umbraco-cms/mcp-hosted` and `umbraco-commerce-mcp`.
  - Hook: `guard-modern-umbraco.mjs` (`PreToolUse` blocking legacy `angular.module('umbraco')` and legacy `package.manifest` patterns).

</details>

<details>
<summary><strong>Tier 4: Legacy &amp; Upgrade Bridge Platform Packs (3 plugins, 9 skills)</strong></summary>

- **`dxc-sitecore-legacy`** (conflicts with `dxc-sitecore`) — [`plugins/platforms/sitecore/dxc-sitecore-legacy/plugin.canonical.json`](../plugins/platforms/sitecore/dxc-sitecore-legacy/plugin.canonical.json)
  - `sitecore-xp-helix-maint`: Sitecore XP/XM 9.x–10.4.1 Helix architecture, MVC/SXA, Solr 9.8.1, `.NET 8` Identity Server (10.4.1), Unicorn/TDS/SCS, SPE, and legacy JSS maintenance.
  - `sitecore-xp-eol-triage`: Evidence-backed EOL risk and security posture audit for Sitecore XP 9.x and 10.x (`net48`, `packages.config`, XP 10.0–10.1 Dec 31 2026 EOL).
  - `sitecore-xp-to-sitecoreai-bridge`: AST and config inventory mapping Helix MVC/SXA renderings, Unicorn/TDS items, and legacy JSS to SitecoreAI Content SDK 1.x+ migration waves.
- **`dxc-optimizely-legacy`** (conflicts with `dxc-optimizely`) — [`plugins/platforms/optimizely/dxc-optimizely-legacy/plugin.canonical.json`](../plugins/platforms/optimizely/dxc-optimizely-legacy/plugin.canonical.json)
  - `optimizely-cms11-12-maint`: Optimizely CMS 11 (`.NET Framework` EOL Apr 2026), CMS 12 (`.NET 8` EOL Nov 2026), `EPiServer.Find` maintenance, and Commerce 14.46+ `BinaryFormatter` remediation.
  - `optimizely-find-to-graph-migrator`: Deterministic Roslyn, `.csproj`, and C# audit scanning `EPiServer.Find` usages and `[Obsolete]` API breaks for Optimizely Graph migration.
  - `optimizely-12-to-13-bridge`: Step-by-step upgrade blueprint from CMS 12 and Commerce 14 to CMS 13, Commerce Connect 15 (`.NET 10`), Visual Builder, and Opti ID.
- **`dxc-umbraco-legacy`** (conflicts with `dxc-umbraco`) — [`plugins/platforms/umbraco/dxc-umbraco-legacy/plugin.canonical.json`](../plugins/platforms/umbraco/dxc-umbraco-legacy/plugin.canonical.json)
  - `umbraco-8-10-13-eol-maint`: Umbraco 8/10/13 LTS legacy maintenance, `.NET 8` Nov 2026 + Umbraco 13 Dec 14 2026 EOL double-whammy, XLTS triage, and cumulative security patch verification.
  - `umbraco-angularjs-inventory`: Deterministic scanner inventorying `App_Plugins/*/package.manifest` AngularJS property editors, dashboards, and legacy C# services.
  - `umbraco-13-to-17-bridge`: End-to-end Umbraco 13 LTS to Umbraco 17 LTS (`.NET 10` + Bellissima Lit) migration playbook, `App_Plugins` rewrite mapping, and DB cutover checklist.

</details>

<details>
<summary><strong>Tier 5: Cross-Cutting — Commerce, Frontend, Migration, QA, Cloud/AI &amp; Managed Ops (6 plugins, 16 skills)</strong></summary>

- **`dxc-agentic-commerce`** — [`plugins/cross-cutting/dxc-agentic-commerce/plugin.canonical.json`](../plugins/cross-cutting/dxc-agentic-commerce/plugin.canonical.json)
  - `agentic-checkout-ucp-acp`: Implement UCP discovery (`/.well-known/ucp`), ACP delegated payment token checkout with zero raw PANs, and MCP Storefront bridges.
  - `composable-commerce-mesh`: Design resilient ERP, PIM, OMS, Avalara/Vertex Tax, and Adyen/Stripe/OrderCloud integration contracts with circuit breakers.
  - `catalog-pricing-feed-audit`: Audit SKU/variant hierarchies, B2B contract price books, and real-time inventory freshness for agentic commerce feeds.
- **`dxc-composable-fe`** — [`plugins/cross-cutting/dxc-composable-fe/plugin.canonical.json`](../plugins/cross-cutting/dxc-composable-fe/plugin.canonical.json)
  - `dxc-edge-storefront`: Architect multi-brand Next.js App Router storefronts with ISR/PPR, webhook `cacheTag` invalidation, edge cart state, and sub-second LCP budgets.
  - `atomic-ui-craft`: Enforce anti-AI-slop semantic design tokens, WCAG AA accessible checkout UX, and strict JS bundle and motion budgets.
- **`dxc-migration-data`** — [`plugins/cross-cutting/dxc-migration-data/plugin.canonical.json`](../plugins/cross-cutting/dxc-migration-data/plugin.canonical.json)
  - `content-catalog-etl`: Design idempotent, resumable ETL pipelines for CMS pages, SKUs, B2B accounts, DAM assets, link rewriting, and parity diff reports.
  - `seo-redirect-parity`: Audit 100k+ URL pre/post cutover parity for 301 redirect maps, loops, chains, `hreflang` matrices, canonicals, and faceted crawl budgets.
- **`dxc-qa-launch-growth`** — [`plugins/cross-cutting/dxc-qa-launch-growth/plugin.canonical.json`](../plugins/cross-cutting/dxc-qa-launch-growth/plugin.canonical.json)
  - `peak-launch-gate`: Execute pre-launch production gates for E2E checkout, WCAG 2.2 AA, CWV/LCP, Black Friday load readiness, and PCI/GDPR/OWASP headers.
  - `cro-analytics-geo`: Validate GA4/CDP ecommerce contracts, experimentation Sample Ratio Mismatch (SRM) chi-square checks, and 2026 GEO JSON-LD `@graph` markup.
  - `launch-eval-scorecard`: Run regression eval capture, SkillShift drift tracking, and interactive Scorecard reporting linked to [`benchmarks/scorecard.html`](../benchmarks/scorecard.html).
- **`dxc-cloud-data-ai`** — [`plugins/cross-cutting/dxc-cloud-data-ai/plugin.canonical.json`](../plugins/cross-cutting/dxc-cloud-data-ai/plugin.canonical.json)
  - `azure-dxc-cloud-arch`: Design and verify Azure Front Door, Private Link, Managed Identity, App Service/AKS autoscaling, Bicep/Terraform IaC, and FinOps budgets.
  - `enterprise-data-ai-context`: Architect Databricks/Microsoft Fabric lakehouse and CDP pipelines, Enterprise AI Context Architecture (RAG/MCP grounding, PII masking), and document-to-ERP OCR/NER.
  - `coveo-enterprise-search`: Configure Coveo AI Search & Relevance pipelines, commerce merchandising rules, ML query suggestions, and Atomic/Headless SDK connectors.
- **`dxc-managed-ops`** — [`plugins/cross-cutting/dxc-managed-ops/plugin.canonical.json`](../plugins/cross-cutting/dxc-managed-ops/plugin.canonical.json)
  - `managed-sre-incident-ops`: Execute 24x7 enterprise SLA runbooks, synthetic monitoring, predictive downtime triage, OpenTelemetry/App Insights alerts, and zero-downtime cumulative patching.
  - `value-realization-qbr`: Build executive Value Realization QBR scorecards tracking conversion, CWV, search relevance, editorial velocity, ROI attribution, and optimization roadmaps.
  - `client-codelivery-enablement`: Govern collaborative client co-delivery, engineering handoff rubrics, editorial training, and zero-lock-in knowledge transfer readiness.

</details>

---

## 3. All 19 Role + Generation Packs (`packs.json`)

Every pack automatically includes **`atomic-secops`** as its mandatory enterprise safety floor.

### Modern / Legacy / Bridge Platform Symmetry

| Platform | Modern Pack | Legacy Pack | Upgrade Bridge Pack |
| :--- | :--- | :--- | :--- |
| **Sitecore** | `sitecore` (SitecoreAI / XM Cloud) | `sitecore-legacy` (XP / XM 9–10.4) | `sitecore-migrate` (XP / JSS -> Content SDK) |
| **Optimizely** | `optimizely` (CMS 13 + Graph) | `optimizely-legacy` (CMS 12 + Find) | `optimizely-migrate` (CMS 12 -> CMS 13) |
| **Umbraco** | `umbraco` (Umbraco 17 Bellissima) | `umbraco-legacy` (Umbraco 13 LTS) | `umbraco-migrate` (AngularJS -> Lit) |

### Full 19-Pack Index

| Pack ID | Platform / Gen | Included Plugins | Roles |
| :--- | :--- | :--- | :--- |
| `agency-operator` | `universal` / `universal` | `atomic-core`, `atomic-secops`, `dxc-ba-delivery`, `dxc-strategy-presales` | `strategy`, `ba`, `architect` |
| `strategy` | `universal` / `universal` | `atomic-secops`, `dxc-strategy-presales` | `strategy`, `architect` |
| `design` | `universal` / `universal` | `atomic-secops`, `dxc-composable-fe`, `dxc-ux-design-systems` | `ux`, `frontend` |
| `delivery` | `universal` / `universal` | `atomic-secops`, `dxc-ba-delivery`, `dxc-qa-launch-growth`, `dxc-strategy-presales` | `ba`, `qa` |
| `sitecore` | `sitecore` / `modern` | `atomic-secops`, `dxc-sitecore` | `architect`, `dev`, `frontend`, `qa` |
| `sitecore-legacy` | `sitecore` / `legacy` | `atomic-secops`, `dxc-sitecore-legacy` | `architect`, `dev`, `qa` |
| `sitecore-migrate` | `sitecore` / `bridge` | `atomic-secops`, `dxc-migration-data`, `dxc-sitecore-legacy` | `migration`, `architect`, `dev` |
| `optimizely` | `optimizely` / `modern` | `atomic-secops`, `dxc-optimizely` | `architect`, `dev`, `frontend`, `qa` |
| `optimizely-legacy` | `optimizely` / `legacy` | `atomic-secops`, `dxc-optimizely-legacy` | `architect`, `dev`, `qa` |
| `optimizely-migrate` | `optimizely` / `bridge` | `atomic-secops`, `dxc-migration-data`, `dxc-optimizely-legacy` | `migration`, `architect`, `dev` |
| `umbraco` | `umbraco` / `modern` | `atomic-secops`, `dxc-umbraco` | `architect`, `dev`, `frontend`, `qa` |
| `umbraco-legacy` | `umbraco` / `legacy` | `atomic-secops`, `dxc-umbraco-legacy` | `architect`, `dev`, `qa` |
| `umbraco-migrate` | `umbraco` / `bridge` | `atomic-secops`, `dxc-migration-data`, `dxc-umbraco-legacy` | `migration`, `architect`, `dev` |
| `commerce` | `multi` / `modern` | `atomic-secops`, `dxc-agentic-commerce`, `dxc-optimizely`, `dxc-sitecore`, `dxc-umbraco` | `commerce`, `architect`, `dev` |
| `frontend` | `universal` / `modern` | `atomic-secops`, `dxc-composable-fe`, `dxc-optimizely`, `dxc-sitecore`, `dxc-umbraco` | `frontend`, `ux`, `qa` |
| `migration` | `multi` / `bridge` | `atomic-secops`, `dxc-migration-data`, `dxc-optimizely-legacy`, `dxc-sitecore-legacy`, `dxc-umbraco-legacy` | `migration`, `ba`, `qa` |
| `launch-growth` | `universal` / `universal` | `atomic-secops`, `dxc-qa-launch-growth` | `growth`, `qa`, `strategy` |
| `cloud-data-ai` | `universal` / `modern` | `atomic-secops`, `dxc-cloud-data-ai` | `cloud`, `data-ai`, `architect` |
| `managed-ops` | `universal` / `universal` | `atomic-secops`, `dxc-managed-ops` | `ops`, `qa`, `growth` |

---

## 4. All 5 Engagement Execution Playbooks (`playbooks/*.json`)

| Playbook ID | Phases | Human Gates | Recommended Packs | Definition |
| :--- | :---: | :---: | :--- | :--- |
| `rfp-to-proposal` | 5 | 2 | `agency-operator`, `strategy`, `design`, `delivery`, `cloud-data-ai` | [`playbooks/rfp-to-proposal.json`](../playbooks/rfp-to-proposal.json) |
| `legacy-eol-modernization` | 6 | 2 | `agency-operator`, `sitecore-migrate`, `optimizely-migrate`, `umbraco-migrate`, `migration` | [`playbooks/legacy-eol-modernization.json`](../playbooks/legacy-eol-modernization.json) |
| `multi-brand-b2b-commerce` | 6 | 2 | `agency-operator`, `commerce`, `frontend`, `sitecore`, `optimizely`, `launch-growth` | [`playbooks/multi-brand-b2b-commerce.json`](../playbooks/multi-brand-b2b-commerce.json) |
| `azure-data-ai-search` | 5 | 2 | `agency-operator`, `cloud-data-ai`, `managed-ops` | [`playbooks/azure-data-ai-search.json`](../playbooks/azure-data-ai-search.json) |
| `managed-ops-qbr` | 4 | 2 | `agency-operator`, `managed-ops`, `launch-growth` | [`playbooks/managed-ops-qbr.json`](../playbooks/managed-ops-qbr.json) |

---

## 5. Bundled `@atomic-dx/mcp-server` (6 Tools + 4 Resources)

Zero-dependency stdio JSON-RPC 2.0 MCP server (`protocolVersion: "2025-11-25"`, `serverInfo: { name: "atomic-dx-mcp", version: "1.0.0" }`) implemented in [`packages/mcp-server/src/tools.ts`](../packages/mcp-server/src/tools.ts) and [`packages/mcp-server/src/resources.ts`](../packages/mcp-server/src/resources.ts):

### Tools (6)

1. `atomic_plan_delegation` — Select the matching engagement playbook under `1 + 3`, assign progressive skills, map parallel phases and human approval gates, and exclude conflicting legacy/modern plugins.
2. `atomic_detect_estate` — Inspect a repository for Sitecore, Optimizely, or Umbraco packages, TFMs, EOL flags, and recommended pack.
3. `atomic_generate_dxp` — Generate Sitecore Content SDK, Optimizely CMS 13/Graph, Umbraco 17 uSync/Bellissima, and Gherkin QA artifacts from a canonical `atomic-content-model` JSON file.
4. `atomic_init_client` — Scaffold a client-isolated workspace (`.atomic-dx.json`, `.agents/plugins.json`, `AGENTS.md`) pinned to a non-conflicting pack.
5. `atomic_audit_repo` — Run SkillsBench token budget, portability, stealth Unicode, and Toxic-Flow security auditing across all plugins.
6. `atomic_list_team` — Query the `1 + 3` Skills-First roster filtered by `role` or `platform`.

### Resources (4)

1. `atomic://registry` — Compiled plugin, agent, skill, hook, and capability registry (`registry.json`).
2. `atomic://packs` — All 19 resolved Role + Generation packs (`packs.json`).
3. `atomic://scorecard` — Deterministic trigger F1, task pass@1, collision, and SkillShift drift metrics (`benchmarks/scorecard.json`).
4. `atomic://playbooks` — All 5 engagement execution playbooks (`playbooks/*.json`).

---

## 6. All 6 Compiled Runtime Targets (`dist/`)

Every canonical plugin compiles deterministically via `pnpm compile` into six runtime distributions:

| Target | Output Directory | Runtime Artifacts |
| :--- | :--- | :--- |
| **skills.sh (AAIF)** | `dist/skills-sh/` | Portable AAIF skill directories (`SKILL.md`, `scripts/`, `references/`, `assets/`) |
| **Google Antigravity** | `dist/antigravity/` | `plugin.json`, `hooks.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/`, `agents/` |
| **Claude Code** | `dist/claude-code/` | Marketplace registry & `${CLAUDE_PLUGIN_ROOT}` plugin bundles |
| **Cursor** | `dist/cursor/` | `.cursor-plugin/marketplace.json`, `.mdc` rules, skills, and MCP config |
| **OpenAI Codex** | `dist/codex/` | `.agents/plugins/marketplace.json` & `extensions.com.openai` manifests |
| **Gemini CLI** | `dist/gemini-cli/` | `gemini-extension.json` & `.agents/skills/` extension bundles |
