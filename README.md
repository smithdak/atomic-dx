# atomic-dx

**A World-Class DXC Consulting Agency in a Box for 1 Human Operator or a Lean Team** — full-lifecycle enterprise delivery across **Sitecore**, **Optimizely**, **Umbraco** (both **Modern** cloud/LTS and **Legacy** / upgrade bridges), **Azure Cloud / Databricks / Coveo AI**, **24x7 Managed SRE Ops & Value Realization QBRs**, **Atomic Design**, and **Agentic Commerce (UCP / ACP / MCP)**.

## 5-Strata Agency Architecture

```text
+-----------------------------------------------------------------------------+
| STRATUM 5: MULTI-RUNTIME COMPILER, MCP SERVER & VERIFICATION GATE           |
|   dist/{skills-sh, antigravity, claude-code, cursor, codex, gemini-cli}     |
|   @atomic-dx/mcp-server (6 tools, 4 resources) | pnpm test (13 checks)      |
+-----------------------------------------------------------------------------+
| STRATUM 4: CROSS-CUTTING, CLOUD/AI & MANAGED OPS                            |
|   dxc-agentic-commerce | dxc-composable-fe | dxc-migration-data             |
|   dxc-qa-launch-growth | dxc-cloud-data-ai | dxc-managed-ops                |
+-----------------------------------------------------------------------------+
| STRATUM 3: PLATFORM + GENERATION PACKS (Strict conflictsWith Isolation)     |
|   Modern:  dxc-sitecore        | dxc-optimizely        | dxc-umbraco        |
|   Legacy:  dxc-sitecore-legacy | dxc-optimizely-legacy | dxc-umbraco-legacy |
+-----------------------------------------------------------------------------+
| STRATUM 2: TEAM LIFECYCLE, PLAYBOOKS & CANONICAL SCHEMAS                    |
|   dxc-strategy-presales -> dxc-ux-design-systems -> dxc-ba-delivery         |
|   playbooks/*.json (5 engagement playbooks) | schemas/*.schema.json         |
+-----------------------------------------------------------------------------+
| STRATUM 1: CORE COMMAND, SECOPS & 3 ISOLATION BOUNDARIES                     |
|   atomic-core (principal-fde main loop, compiler, MCP)                      |
|   atomic-secops (PreToolUse isolation guard, secops-auditor)                |
|   estate-scout (context-quarantine) | independent-reviewer (fresh critic)   |
+-----------------------------------------------------------------------------+
```

## What `atomic-dx` Delivers for 1 Human Operator

- **Skills-First Frontier Loop (`atomic-dx team`):** One human operator partners with **`@principal-fde`** (`atomic-core`), which progressively loads **49 skills** across **17 modular plugins** on demand and delegates strictly across **3 isolation boundaries** (`@estate-scout`, `@secops-auditor`, `@independent-reviewer`).
- **5 Engagement Execution Playbooks (`atomic-dx delegate`):** Deterministic multi-phase playbooks (`playbooks/*.json`) encoding `isolationBoundary`, progressively loaded `skills`, parallel tracks, I/O contracts, executable verifier scripts, and **Human Operator Approval Gates** across presales, EOL modernization, multi-brand B2B commerce, Azure/Data/AI/Coveo, and 24x7 Managed Ops QBRs.
- **Bundled `@atomic-dx/mcp-server` (6 Tools, 4 Resources):** Zero-dependency stdio JSON-RPC 2.0 MCP server (`packages/mcp-server`) exposing live execution planning, estate detection, cross-DXP codegen, client workspace scaffolding, and repository auditing directly inside any MCP-capable agent runtime.
- **Cross-DXP Atomic Codegen (`atomic-dx generate`):** Compiles a single canonical `atomic-content-model.json` deterministically into **SitecoreAI Content SDK 1.x** (React Server Components TSX + SCS module), **Optimizely CMS 13 `.NET 10`** (C# `[ContentType]` models + Optimizely Graph fragments), **Umbraco 17 LTS** (uSync v17 XML + Delivery API types + Bellissima Lit elements), and **BA/QA Gherkin** feature specs.
- **Client-Isolated Workspace Bootstrap (`atomic-dx init-client`):** Scaffolds client-scoped `.atomic-dx.json` (`strictClientIsolation: true`), `.agents/plugins.json`, and `AGENTS.md` enforced by the `atomic-secops` `PreToolUse` hook to block cross-client path traversal or credential/PAN egress.
- **AX Recoverability Standard:** All 4 `PreToolUse` hooks (`atomic-secops`, `dxc-sitecore`, `dxc-optimizely`, `dxc-umbraco`) emit actionable remediation guidance and support `--explain` structured JSON (`{ decision, code, severity, message, remediation }`).
- **Enterprise B2B Commerce, Cloud/AI & Managed Ops Depth:** Production blueprints for cXML/OCI PunchOut (Ariba/Coupa), Tax Exemption Certificates (Avalara/Vertex), LTL/Freight & split-shipment fulfillment, Buyer Group Approval Rules, ERP circuit-breakers, OneWeb multi-brand governance, Azure Front Door/AKS FinOps, Databricks/Fabric CDP & OCR/NER, Coveo AI Search, AEO/GEO (`@graph` JSON-LD + `llms.txt`), and 24x7 SRE Value Realization QBRs.

## Why 1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries (Not a 17-Agent Org Chart)

Most multi-agent frameworks copy Conway's Law into a 17-persona org chart—one subagent per job title. On frontier models, role-playing personas degrade delivery quality and burn tokens:

- **Zero lossy telephone-game handoffs:** Strategy, UX schema, backend DXP, commerce, cloud, and launch checks share tightly coupled invariants. Keeping execution inside **`@principal-fde`** preserves one continuous, lossless context loop.
- **2x–5x lower token & latency overhead:** Instead of spawning 17 subagents that each re-read the codebase and serialize handoff summaries, `@principal-fde` progressively loads only the **2–3 `SKILL.md` workflows** needed for the current phase from **17 modular skill plugins (49 skills total)**.
- **Subagents only for structural isolation:** Subagents are reserved strictly for boundaries where isolation improves accuracy or safety:

| Agent | Plugin | Isolation Boundary | Tool Access | Architectural Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `@principal-fde` | `atomic-core` | `main-loop` | Read / Write / Edit / Run | Primary execution loop: holds full client context end-to-end, loads 2–3 progressive skills per phase, calls `@atomic-dx/mcp-server`, enforces `PreToolUse` AX recovery and human approval gates. |
| `@estate-scout` | `dxc-migration-data` | `context-quarantine` | Read-only (`read_file`, `run_command`) | Isolates high-noise discovery (legacy Sitecore XP / Optimizely 11–12 / Umbraco 8–13 codebases, 100k+ URL crawls, dense RFPs) outside the main loop and returns compact JSON dossiers. |
| `@secops-auditor` | `atomic-secops` | `adversarial-security` | Read-only (`read_file`, `run_command`) | Independent adversarial verification of `.atomic-dx.json` client isolation, PCI/PII egress, ToxicSkills/DDIPE hygiene, and UCP/ACP delegated payment guardrails. |
| `@independent-reviewer` | `dxc-qa-launch-growth` | `independent-review` | Read-only (`read_file`, `run_command`) | Fresh-eyes principal architecture, PR, modern/legacy DXP compliance, WCAG 2.2 AA, AEO/GEO, CWV, and go-live readiness critic with zero confirmation bias (`PASS` / `CONDITIONAL` / `BLOCK`). |

### 17 Modular Skill Plugins (49 Progressive Skills Loaded On Demand)

| Domain | Plugins (17) | Progressive Skills Loaded by `@principal-fde` (49) |
| :--- | :--- | :--- |
| **Core & SecOps** | `atomic-core`, `atomic-secops` | `skill-author-eval`, `multi-runtime-compiler`, `skillshift-drift-audit`, `client-isolation-guard`, `toxic-skills-auditor`, `pci-pii-egress-check` |
| **Strategy / UX / BA** | `dxc-strategy-presales`, `dxc-ux-design-systems`, `dxc-ba-delivery` | `rfp-discovery-synthesizer`, `dxc-platform-selector`, `sow-sizing-estimator`, `atomic-design-to-schema`, `ux-ia-checkout-teardown`, `wcag-inclusive-design`, `dxc-story-ac-craft`, `exec-steerco-raid`, `uat-cutover-orchestrator` |
| **Platforms (Modern)** | `dxc-sitecore`, `dxc-optimizely`, `dxc-umbraco` | `sitecore-content-sdk-arch`, `sitecore-ordercloud-b2b`, `sitecore-mcp-orchestrator`, `optimizely-cms13-graph-arch`, `optimizely-commerce-15-configured`, `optimizely-mark-experimentation-geo`, `umbraco-17-lts-compose`, `umbraco-bellissima-commerce`, `umbraco-mcp-chaining-ops` |
| **Platforms (Legacy)** | `dxc-sitecore-legacy`, `dxc-optimizely-legacy`, `dxc-umbraco-legacy` | `sitecore-xp-helix-maint`, `sitecore-xp-eol-triage`, `sitecore-xp-to-sitecoreai-bridge`, `optimizely-cms11-12-maint`, `optimizely-find-to-graph-migrator`, `optimizely-12-to-13-bridge`, `umbraco-8-10-13-eol-maint`, `umbraco-angularjs-inventory`, `umbraco-13-to-17-bridge` |
| **Commerce / FE / Migration / QA** | `dxc-agentic-commerce`, `dxc-composable-fe`, `dxc-migration-data`, `dxc-qa-launch-growth` | `agentic-checkout-ucp-acp`, `composable-commerce-mesh`, `catalog-pricing-feed-audit`, `dxc-edge-storefront`, `atomic-ui-craft`, `content-catalog-etl`, `seo-redirect-parity`, `peak-launch-gate`, `cro-analytics-geo`, `launch-eval-scorecard` |
| **Cloud / Data / AI & Ops** | `dxc-cloud-data-ai`, `dxc-managed-ops` | `azure-dxc-cloud-arch`, `enterprise-data-ai-context`, `coveo-enterprise-search`, `managed-sre-incident-ops`, `value-realization-qbr`, `client-codelivery-enablement` |

## 5 Engagement Execution Playbooks (`atomic-dx delegate`)

Stored in `playbooks/*.json` (validated against `schemas/playbook.schema.json`), each playbook binds phases to one of the 4 agents (`ownerAgent`), its `isolationBoundary`, progressively loaded `skills`, parallel tracks, I/O contracts, deterministic verifier scripts, and Human Operator Approval Gates:

| Playbook ID | Engagement Scope | Execution Flow & Isolation Boundaries |
| :--- | :--- | :--- |
| `rfp-to-proposal` | RFP discovery, weighted TCO scoring, Atomic schema, Azure/Coveo architecture, and SOW + RAID approval | `@estate-scout` (`context-quarantine`) -> `@principal-fde` (`main-loop`) -> `@independent-reviewer` (`independent-review`) |
| `legacy-eol-modernization` | Estate detection, client isolation, EOL triage, parallel modern codegen + ETL/301 parity, and launch cutover | `@estate-scout` -> `@secops-auditor` (`adversarial-security`) -> `@estate-scout` -> `@principal-fde` -> `@independent-reviewer` |
| `multi-brand-b2b-commerce` | OneWeb Atomic schema, B2B PunchOut/LTL/ERP + UCP/ACP checkout, edge storefront, and Black Friday gate | `@principal-fde` (`main-loop` across schema, DXP, B2B/UCP, edge FE) -> `@independent-reviewer` (`independent-review`) |
| `azure-data-ai-search` | Azure landing zone & FinOps, Databricks/Fabric AI Context & OCR/NER, Coveo AI Search, and SecOps sign-off | `@principal-fde` (`main-loop`) -> `@secops-auditor` (`adversarial-security`) -> `@independent-reviewer` (`independent-review`) |
| `managed-ops-qbr` | 24x7 SRE SLA telemetry, patch & SkillShift drift audit, executive Value Realization QBR, and co-delivery handoff | `@principal-fde` (`main-loop`) + `@secops-auditor` (`adversarial-security`) -> `@independent-reviewer` (`independent-review`) |

## Bundled `@atomic-dx/mcp-server` (6 Tools, 4 Resources)

`packages/mcp-server` implements a pure zero-dependency stdio JSON-RPC 2.0 MCP server (`protocolVersion: "2025-11-25"`), pre-wired into `atomic-core` for Antigravity, Claude Code, Cursor, Codex, and Gemini CLI:

- **Tools (6):**
  1. `atomic_plan_delegation` — Synthesizes a phase-by-phase Skills-First execution plan from an objective or `playbookId`, client slug, and platform/generation filters.
  2. `atomic_detect_estate` — Detects DXP platform, generation, EOL exposure, and recommended pack for a project directory.
  3. `atomic_generate_dxp` — Runs deterministic Cross-DXP Atomic Codegen (`sitecore`, `optimizely`, `umbraco`, `gherkin`, or `all`).
  4. `atomic_init_client` — Scaffolds a client-isolated workspace (`.atomic-dx.json`, `.agents/plugins.json`, `AGENTS.md`).
  5. `atomic_audit_repo` — Executes SkillsBench token-budget, toxic-flow, and hygiene security audits across the suite.
  6. `atomic_list_team` — Queries the 4-agent Skills-First roster (`principal-fde` + 3 isolation boundaries) filtered by `role` or `platform`.
- **Resources (4):** `atomic://registry`, `atomic://packs`, `atomic://scorecard`, `atomic://playbooks`.

## Modern vs. Legacy Symmetry & 19 Role + Generation Packs

Platform packs enforce strict modern/legacy/bridge naming symmetry and mutual `conflictsWith` boundaries so deprecated APIs never bleed into modern codebases:

| Platform | Modern Pack | Legacy Pack | Upgrade Bridge Pack |
| :--- | :--- | :--- | :--- |
| **Sitecore** | `sitecore` (SitecoreAI / XM Cloud) | `sitecore-legacy` (XP / XM 9–10.4) | `sitecore-migrate` (XP / JSS -> Content SDK) |
| **Optimizely** | `optimizely` (CMS 13 + Graph) | `optimizely-legacy` (CMS 12 + Find) | `optimizely-migrate` (CMS 12 -> CMS 13) |
| **Umbraco** | `umbraco` (Umbraco 17 Bellissima) | `umbraco-legacy` (Umbraco 13 LTS) | `umbraco-migrate` (AngularJS -> Lit) |

All 19 curated **Role + Generation Packs** (each enforcing the `atomic-secops` safety floor):

| Pack | Focus |
| :--- | :--- |
| `agency-operator` | Default 1-human-operator command center (`atomic-core`, `atomic-secops`, strategy, BA delivery) |
| `strategy` | Discovery, domain modeling, content strategy, governance |
| `design` | Atomic Design systems, UX taxonomy, Figma/component contracts |
| `delivery` | BA acceptance criteria, QA verification, accessibility & release gates |
| `sitecore` | Modern SitecoreAI / XM Cloud + Content SDK 1.x |
| `sitecore-legacy` | Legacy Sitecore XP / XM 9–10.4 (`net48`, MVC, Helix, JSS) |
| `sitecore-migrate` | Sitecore XP / JSS -> SitecoreAI Content SDK upgrade bridge |
| `optimizely` | Modern Optimizely CMS 13 + Optimizely Graph (`net10.0`) |
| `optimizely-legacy` | Legacy Optimizely CMS 12 + Find (`EPiServer.Find`, `net8.0`) |
| `optimizely-migrate` | Optimizely CMS 12 / Find -> CMS 13 / Graph upgrade bridge |
| `umbraco` | Modern Umbraco 17 Bellissima (`net10.0` + Lit Web Components) |
| `umbraco-legacy` | Legacy Umbraco 13 LTS (`net8.0` + AngularJS `App_Plugins`) |
| `umbraco-migrate` | Umbraco 13 AngularJS -> Umbraco 17 Bellissima upgrade bridge |
| `commerce` | Agentic Commerce (UCP, ACP, MCP) & B2B/B2C enterprise mesh |
| `frontend` | Next.js / React / Lit / headless rendering & Core Web Vitals |
| `migration` | Cross-DXP migration & content-model parity toolkit |
| `launch-growth` | Technical SEO, AEO/GEO `@graph`, experimentation & production readiness |
| `cloud-data-ai` | Azure Front Door/AKS FinOps, Databricks/Fabric CDP & OCR/NER, Coveo AI Search |
| `managed-ops` | 24x7 Managed SRE Support, predictive alerting, Value Realization QBRs & co-delivery |

## CLI Commands & Quick Start

```bash
# Install dependencies
pnpm install

# Inspect the 4-agent Skills-First roster (1 Principal FDE + 3 Isolation Boundaries)
pnpm team -- --json

# Generate a phase-by-phase Skills-First execution plan from a playbook or free-text objective
pnpm delegate -- rfp-to-proposal --client meridian --platform sitecore --json

# Detect DXP platform, generation, EOL flags, and recommended pack
pnpm exec tsx packages/cli/src/cli.ts detect ./path/to/project

# Bootstrap a client-isolated workspace (.atomic-dx.json, .agents/plugins.json, AGENTS.md)
pnpm exec tsx packages/cli/src/cli.ts init-client acme-corp --pack sitecore --dir ./clients/acme-corp

# Compile canonical Atomic Design JSON to SitecoreAI, Optimizely CMS 13, Umbraco 17 & Gherkin
pnpm exec tsx packages/cli/src/cli.ts generate --model plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json --out ./generated --target all

# List all 19 Role+Generation packs & print 6-runtime install commands
pnpm exec tsx packages/cli/src/cli.ts packs
pnpm exec tsx packages/cli/src/cli.ts install-cmd --pack agency-operator --target all

# Start the bundled stdio JSON-RPC 2.0 MCP server
pnpm mcp

# Run executive Pass/Fail diagnostics (compile, security audit, evals)
pnpm exec tsx packages/cli/src/cli.ts doctor

# Build, compile 6 targets, audit security/SkillsBench, evaluate Trigger F1 + drift, and verify
pnpm compile
pnpm audit:skills
pnpm eval:all
pnpm test
```

## Benchmark Scorecard

<!-- SCORECARD:START -->
**Last evaluated:** 2026-11-28T18:53:48.125Z | **Mode:** `deterministic` | **Trigger F1:** 100.0% | **Tasks:** 49/49 | **Collisions:** 0 | **Drift Flags:** 0

| Plugin | Skills | Trigger Recall | Precision | F1 | Tasks | Baseline -> Current (Delta) | Drift |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `atomic-core` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 50.0% -> 94.0% (+44.0%) | healthy |
| `atomic-secops` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 42.7% -> 96.3% (+53.7%) | healthy |
| `dxc-agentic-commerce` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 40.3% -> 92.3% (+52.0%) | healthy |
| `dxc-ba-delivery` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 52.0% -> 93.7% (+41.7%) | healthy |
| `dxc-cloud-data-ai` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 42.0% -> 93.7% (+51.7%) | healthy |
| `dxc-composable-fe` | 2 | 100.0% | 100.0% | 100.0% | 2/2 | 49.5% -> 93.5% (+44.0%) | healthy |
| `dxc-managed-ops` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 43.0% -> 93.7% (+50.7%) | healthy |
| `dxc-migration-data` | 2 | 100.0% | 100.0% | 100.0% | 2/2 | 41.5% -> 93.5% (+52.0%) | healthy |
| `dxc-optimizely` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 45.0% -> 92.3% (+47.3%) | healthy |
| `dxc-optimizely-legacy` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 40.7% -> 92.7% (+52.0%) | healthy |
| `dxc-qa-launch-growth` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 47.0% -> 94.3% (+47.3%) | healthy |
| `dxc-sitecore` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 35.0% -> 85.0% (+50.0%) | healthy |
| `dxc-sitecore-legacy` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 35.0% -> 85.0% (+50.0%) | healthy |
| `dxc-strategy-presales` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 49.3% -> 92.7% (+43.3%) | healthy |
| `dxc-umbraco` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 50.7% -> 92.0% (+41.3%) | healthy |
| `dxc-umbraco-legacy` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 47.7% -> 92.3% (+44.7%) | healthy |
| `dxc-ux-design-systems` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 46.7% -> 94.3% (+47.7%) | healthy |
<!-- SCORECARD:END -->

## 4-Tab DXC Agency Command Center

Open [benchmarks/scorecard.html](benchmarks/scorecard.html) (zero build step, offline-ready, dark/light mode, accessible ARIA tabs with Arrow/Home/End keyboard navigation) to explore:
1. **Eval Scorecard & Hallucination Cliff:** KPI strip, Baseline vs. With-Skill pass@1 uplift across all 17 plugins, Platform/Generation/Drift filters, Sort selector, Collision monitor, Markdown summary copy, and CSV export.
2. **19-Pack Explorer:** Interactive browser across all 19 packs (synced via `PACKS_DATA`), showing included plugins, `atomic-secops` floor status, `conflictsWith` isolation, and 1-click install commands across all 6 runtimes.
3. **Cross-DXP Atomic Codegen Preview:** Interactive side-by-side preview of `atomic-content-model.json` compiled into SitecoreAI Content SDK 1.x TSX + SCS, Optimizely CMS 13 `.NET 10` C# + Graph, Umbraco 17 LTS uSync XML + Bellissima Lit, and BA/QA Gherkin.
4. **Principal FDE & Execution Studio:** Architectural breakdown of the **1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries** model, **4-Agent Roster** (`principal-fde`, `estate-scout`, `secops-auditor`, `independent-reviewer`) + 17-plugin / 49-skill domain map (synced via `TEAM_DATA` + live `../registry.json`), and **5 Engagement Execution Graphs** (synced via `PLAYBOOKS_DATA` + `playbooks/*.json`) showing each phase's `ownerAgent`, `isolationBoundary` badge, progressively loaded `skills` pills, deterministic verifier script, Human Operator Approval Gate, and 1-click Copy `atomic-dx delegate <id>`.

## Multi-Target Distribution

Every plugin authored in `plugins/**/plugin.canonical.json` compiles deterministically into `dist/`:
1. `dist/skills-sh/` — [skills.sh](https://skills.sh) portable AAIF skill bundles
2. `dist/antigravity/` — Google Antigravity plugins (`plugin.json`, `hooks.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/`, `agents/`)
3. `dist/claude-code/` — Claude Code marketplace & `${CLAUDE_PLUGIN_ROOT}` plugins
4. `dist/cursor/` — Cursor marketplace, `.mdc` rules, skills & MCP config
5. `dist/codex/` — OpenAI Codex `.agents/plugins/` marketplace & `extensions.com.openai` manifests
6. `dist/gemini-cli/` — Gemini CLI `gemini-extension.json` & `.agents/skills/` bundles

See [CONTRIBUTING.md](CONTRIBUTING.md) and [LICENSE](LICENSE).
