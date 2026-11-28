# Executive Overview: Partner, CTO & Practice Lead Brief

**`atomic-dx` turns a single human operator—or a lean senior Forward-Deployed Engineer (FDE) pod—into a Fortune 100–1000 digital experience and agentic commerce practice.**

Instead of coordinating siloed multi-week handoffs across Sitecore, Optimizely, Umbraco, UX, BA, Commerce, Azure/AI, and SRE teams, one operator partners with **`@principal-fde`** inside a deterministic, security-isolated execution spine: **1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries** across **17 modular plugins**, **19 Role + Generation packs**, and **5 engagement execution playbooks**.

---

## 1. Where Agency Leverage Comes From

Modern enterprise DXP delivery breaks down in three places: **fragmented platform expertise**, **lossy human/agent handoffs**, and **hallucinated legacy APIs**. `atomic-dx` eliminates all three structurally:

- **One Lossless Execution Loop (`@principal-fde`):** Strategy, Atomic Design schema contracts, BA Gherkin criteria, DXP implementation, B2B commerce, Azure/Coveo architecture, and SRE telemetry share tight invariants. Keeping execution in `@principal-fde` with on-demand loading of **2–3 progressive skills per phase** avoids the 2x–5x token overhead and context drift of persona-based multi-agent org charts.
- **Three Hard Structural Isolation Boundaries:** Subagents are deployed strictly where isolation improves accuracy or safety:
  - **`@estate-scout` (`context-quarantine`):** Quarantines 100-page RFPs, sprawling legacy Helix/MVC/AngularJS codebases, and 100k+ URL crawl exports outside the main loop, returning compact JSON dossiers.
  - **`@secops-auditor` (`adversarial-security`):** Read-only verification of `.atomic-dx.json` client isolation, PCI/PII zero-PAN egress, Toxic-Flow capability trifectas, and UCP/ACP payment guardrails.
  - **`@independent-reviewer` (`independent-review`):** Fresh-eyes principal critic enforcing zero confirmation bias across modern vs. legacy DXP compliance, WCAG 2.2 AA, Core Web Vitals, AEO/GEO `@graph` JSON-LD, and go-live readiness (`PASS` / `CONDITIONAL` / `BLOCK`).
- **Cross-DXP Atomic Codegen (`atomic-dx generate`):** Compiles one canonical `atomic-content-model.json` deterministically into **SitecoreAI Content SDK 1.x** (RSC TSX + SCS), **Optimizely CMS 13 `.NET 10`** (C# `[ContentType]` + Graph fragments), **Umbraco 17 LTS** (uSync v17 XML + Delivery API types + Bellissima Lit elements), and **BA/QA Gherkin** feature specs.
- **Hard Generation Separation & AX Hooks:** Mutual `conflictsWith` guards and `PreToolUse` hooks (`--explain` structured JSON) block legacy APIs (`Sitecore.Mvc`, `@sitecore-jss`, `EPiServer.Find`, `BinaryFormatter`, AngularJS `App_Plugins`) from ever bleeding into modern codebases.

---

## 2. Capability Comparison: Traditional Agency vs. `atomic-dx`

| Delivery Dimension | Traditional Multi-Silo Agency Model | Single-Platform Accelerators / Generic LLMs | `atomic-dx` Composable Agency Spine |
| :--- | :--- | :--- | :--- |
| **Platform Coverage** | Separate Sitecore, Optimizely, and Umbraco practices with duplicated tooling | Locked to one vendor starter kit; generic LLMs hallucinate legacy APIs across versions | Unified modern + legacy + bridge coverage across **Sitecore**, **Optimizely**, and **Umbraco** via 19 conflict-isolated packs |
| **Figma-to-CMS Handoff** | Multi-week spreadsheet mapping; schema drift across UX, BA, and CMS engineers | Manual component scaffolding per CMS; inconsistent field names and localization | Single `atomic-content-model.schema.json` compiled by `atomic-dx generate` to all 3 DXPs + Gherkin AC |
| **Legacy EOL Stabilization & Migration Risk** | High-cost manual discovery of `net48` / `net8.0` EOL cliffs, `EPiServer.Find`, and `App_Plugins`; post-launch 301 surprises | **62%+** stale legacy API bleed in generic LLM PRs; unverified redirect chains | `atomic-dx detect` + `@estate-scout` quarantine + `PreToolUse` anti-legacy hooks + SHA-256 ETL & 100k+ URL 301 parity gate |
| **Agentic & B2B Commerce** | Bespoke ERP/PunchOut/Tax plumbing rebuilt per SOW; slow PCI review cycles | Raw PAN/card fields hallucinated in checkout prompts; no delegation guardrails | `commerce-contract.schema.json` blueprints for cXML/OCI PunchOut, Avalara/Vertex, LTL, **UCP**, **ACP** delegated tokens, and **MCP** tool splits |
| **Cloud, Data, AI & Search** | Siloed cloud/data/search architects disconnected from frontend cache-tag and ACL contracts | Generic cloud snippets lacking FinOps ceilings, RAG tenant ACLs, or Coveo relevance pipelines | Integrated Azure Front Door/Private Link/AKS FinOps, Databricks/Fabric AI Context + OCR/NER, and Coveo AI Search playbooks |
| **Multi-Client CISO Governance** | Shared developer laptops and ad-hoc `.env` hygiene across client engagements | Unscoped agent file access and unvetted third-party skills (Toxic-Flow risks) | `atomic-dx init-client` scaffolds `.atomic-dx.json` (`strictClientIsolation: true`) enforced on every tool call by `atomic-secops` |
| **Post-Launch Managed Ops & QBRs** | Reactive ticket queues disconnected from business KPIs and engineering exit rubrics | No post-launch telemetry, drift detection, or client co-delivery tooling | Built-in 24x7 SRE SLO runbooks, SkillShift eval drift audits, executive Value Realization QBRs, and zero-lock-in co-delivery |

---

## 3. Engagement-Model Mapping (`atomic-dx delegate`)

Every core agency motion maps directly to a deterministic JSON playbook in [`playbooks/`](../playbooks/rfp-to-proposal.json) with explicit `ownerAgent`, `isolationBoundary`, progressive `skills`, verifier commands, and Human Operator Approval Gates:

```text
[1. Presales / RFP] ──> [2. Legacy EOL Modernization] ──> [3. Multi-Brand B2B Build]
        │                            │                                │
        └────────────────────────────┴────────────────────────────────┘
                                     │
                                     ▼
            [4. Azure / Data / Coveo AI] ──> [5. 24x7 Managed Ops QBR]
```

| Stage | Playbook ID (`atomic-dx delegate`) | Operator & Isolation Flow | Primary Packs | Human Approval Gates & Deliverables |
| :--- | :--- | :--- | :--- | :--- |
| **1. Presales / RFP** | [`rfp-to-proposal`](../playbooks/rfp-to-proposal.json) | `@estate-scout` -> `@principal-fde` (parallel Atomic schema + B2B/Cloud/Search arch) -> `@independent-reviewer` | `agency-operator`, `strategy`, `design`, `delivery`, `cloud-data-ai` | **2 gates:** (1) Platform & 3-yr TCO sign-off; (2) SteerCo SOW, INVEST backlog & RAID approval |
| **2. Legacy EOL Modernization** | [`legacy-eol-modernization`](../playbooks/legacy-eol-modernization.json) | `@estate-scout` -> `@secops-auditor` -> `@estate-scout` -> `@principal-fde` (parallel clean-room build + ETL/301 parity) -> `@independent-reviewer` | `agency-operator`, `sitecore-migrate`, `optimizely-migrate`, `umbraco-migrate`, `migration` | **2 gates:** (1) Workspace isolation & XLTS vs. replatform scope; (2) Production DNS cutover & rollback sign-off |
| **3. Multi-Brand B2B Build** | [`multi-brand-b2b-commerce`](../playbooks/multi-brand-b2b-commerce.json) | `@principal-fde` (OneWeb schema, parallel DXP tenant + B2B/UCP/ACP mesh) -> `@secops-auditor` -> `@principal-fde` (edge FE) -> `@independent-reviewer` | `agency-operator`, `commerce`, `frontend`, `sitecore` / `optimizely`, `launch-growth` | **2 gates:** (1) PCI delegated-token & ERP fallback policy; (2) Black Friday load, WCAG 2.2 AA & go-live gate |
| **4. Azure / Data / Coveo AI** | [`azure-data-ai-search`](../playbooks/azure-data-ai-search.json) | `@principal-fde` (Azure FinOps, parallel Databricks/Fabric OCR/NER + Coveo relevance) -> `@secops-auditor` -> `@independent-reviewer` | `agency-operator`, `cloud-data-ai`, `managed-ops` | **2 gates:** (1) Azure Private Link & FinOps spend ceiling; (2) RAG/Coveo tenant ACL & zero-PII egress attestation |
| **5. 24x7 Managed Ops QBR** | [`managed-ops-qbr`](../playbooks/managed-ops-qbr.json) | `@principal-fde` -> `@secops-auditor` (parallel patch/SkillShift drift audit + QBR scorecard) -> `@independent-reviewer` | `agency-operator`, `managed-ops`, `launch-growth` | **2 gates:** (1) CVE patch window & SkillShift drift review; (2) QBR Value Realization & client co-delivery transition |

---

## 4. Measurable Proof & Governance Floor

- **100.0% Trigger F1 / 0 Cross-Catalog Collisions:** Verified deterministically across all **17 plugins** and **49 progressive skills** in [`benchmarks/scorecard.json`](../benchmarks/scorecard.json).
- **+41.3pp to +53.7pp Pass@1 Uplift:** Across all 49 task benchmarks (e.g., `dxc-sitecore` and `dxc-sitecore-legacy` lifting from `35.0%` baseline to `85.0%`; `atomic-secops` lifting from `42.7%` to `96.3%`).
- **6 Portable Agent Runtimes:** Compiled from one canonical source into `dist/skills-sh/`, `dist/antigravity/`, `dist/claude-code/`, `dist/cursor/`, `dist/codex/`, and `dist/gemini-cli/`, backed by [`@atomic-dx/mcp-server`](../packages/mcp-server/package.json).

---

## Navigation

- [Repository Overview (`README.md`)](../README.md)
- [Quickstart Guide (`./quickstart.md`)](./quickstart.md)
- [Architecture Deep-Dive (`./architecture.md`)](./architecture.md)
- [Complete Catalog Reference (`./catalog.md`)](./catalog.md)
- [Fortune 500 Replatform Trace (`../traces/fortune500-replatform-trace.md`)](../traces/fortune500-replatform-trace.md)
