# atomic-dx

**Enterprise Agentic DX & DXP Plugin Suite** for end-to-end delivery across **Sitecore**, **Optimizely**, and **Umbraco** (both **Modern** cloud/LTS and **Legacy** / upgrade bridges), **Atomic Design**, and **Agentic Commerce (UCP / ACP / MCP)**.

## 5-Strata Architecture

```text
+-----------------------------------------------------------------------------+
| STRATUM 5: MULTI-RUNTIME COMPILER & VERIFICATION GATE                       |
|   dist/{skills-sh, antigravity, claude-code, cursor, codex, gemini-cli}     |
|   pnpm test -> typecheck -> build -> compile -> audit:skills -> eval -> ver |
+-----------------------------------------------------------------------------+
| STRATUM 4: CROSS-CUTTING CAPABILITIES                                       |
|   dxc-agentic-commerce  |  dxc-composable-fe  |  dxc-migration-data  |  qa  |
+-----------------------------------------------------------------------------+
| STRATUM 3: PLATFORM + GENERATION PACKS (Strict conflictsWith Isolation)     |
|   Modern:  dxc-sitecore        | dxc-optimizely        | dxc-umbraco        |
|   Legacy:  dxc-sitecore-legacy | dxc-optimizely-legacy | dxc-umbraco-legacy |
+-----------------------------------------------------------------------------+
| STRATUM 2: TEAM LIFECYCLE & CANONICAL SCHEMAS                               |
|   dxc-strategy-presales -> dxc-ux-design-systems -> dxc-ba-delivery         |
|   schemas/{atomic-content-model, commerce-contract, plugin.canonical}.json  |
+-----------------------------------------------------------------------------+
| STRATUM 1: CORE GOVERNANCE & SECOPS                                         |
|   atomic-core (compiler, schemas, packs) | atomic-secops (PreToolUse guard) |
+-----------------------------------------------------------------------------+
```

## What `atomic-dx` Solves

Enterprise DXP engagements rarely operate in greenfield isolation. A single portfolio typically spans:
- **Modern cloud-native DXPs:** SitecoreAI / XM Cloud (`@sitecore-content-sdk/nextjs` 1.x), Optimizely CMS 13 + Optimizely Graph (`net10.0`), Umbraco 17 LTS Bellissima (`net10.0` + Lit).
- **Legacy / LTS production estates:** Sitecore XP / XM 9–10.4 (`net48`, MVC / Helix / JSS), Optimizely CMS 12 + Search & Navigation (`EPiServer.Find`, `net8.0`), Umbraco 13 LTS (`App_Plugins` AngularJS).
- **Active upgrade programs:** Incremental migration bridges from legacy APIs, views, and backoffice extensions to modern equivalents without disrupting live commerce or governance.
- **Full-lifecycle delivery:** Vendor-neutral **Atomic Design** content models (`schemas/atomic-content-model.schema.json`) compiled deterministically across Strategy -> UX -> BA -> CMS Engineering -> QA, plus **Agentic Commerce** contracts (`schemas/commerce-contract.schema.json`) for B2B/B2C UCP, ACP, and MCP integrations.

## Core Engineering Capabilities

- **Cross-DXP Atomic Codegen (`atomic-dx generate`):** Compiles a single canonical `atomic-content-model.json` deterministically into **SitecoreAI Content SDK 1.x** (React Server Components TSX + SCS module), **Optimizely CMS 13 `.NET 10`** (C# `[ContentType]` models + Optimizely Graph fragments), **Umbraco 17 LTS** (uSync v17 XML + Delivery API types + Bellissima Lit elements), and **BA/QA Gherkin** feature specs—with zero legacy API bleed.
- **Client-Isolated Workspace Bootstrap (`atomic-dx init-client`):** Scaffolds client-scoped `.atomic-dx.json` (`strictClientIsolation: true`), `.agents/plugins.json`, and `AGENTS.md` to prevent cross-client data, credential, or path traversal across agency engagements.
- **5 Context-Quarantined Specialist Subagents:** `secops-reviewer`, `sitecore-arch-reviewer`, `optimizely-arch-reviewer`, `umbraco-arch-reviewer`, and `launch-readiness-auditor` shipped in plugin `agents/` directories and compiled to Antigravity and Claude Code.
- **AX Recoverability Standard:** All 4 `PreToolUse` hooks (`atomic-secops`, `dxc-sitecore`, `dxc-optimizely`, `dxc-umbraco`) enforce workspace and modern-SDK guardrails with actionable remediation messages and `--explain` structured JSON (`{ decision, code, severity, message, remediation }`).
- **Enterprise B2B Commerce, Multi-Brand & AEO/GEO Depth:** Production blueprints for cXML/OCI PunchOut (Ariba/Coupa), Tax Exemption Certificates (Avalara/Vertex), LTL/Freight & split-shipment fulfillment, Buyer Group Approval Rules & Cost Centers, ERP outage circuit-breakers, OneWeb multi-brand tenant governance, Mark AI (formerly Opal) workflows, and Answer Engine / Generative Engine Optimization (`@graph` JSON-LD + `llms.txt`).

## 15-Plugin Suite

| Plugin | Tier | Platform | Generation | Skills | Hooks / Agents / MCP |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `atomic-core` | Core | `universal` | `universal` | 3 | — |
| `atomic-secops` | Core | `universal` | `universal` | 3 | `PreToolUse` isolation guard (`--explain`) · `secops-reviewer` |
| `dxc-strategy-presales` | Team | `universal` | `universal` | 3 | — |
| `dxc-ux-design-systems` | Team | `universal` | `universal` | 3 | — |
| `dxc-ba-delivery` | Team | `universal` | `universal` | 3 | — |
| `dxc-sitecore` | Platform | `sitecore` | `modern` | 3 | `PreToolUse` modern guard (`--explain`) · `sitecore-arch-reviewer` · 2 MCP |
| `dxc-sitecore-legacy` | Platform | `sitecore` | `legacy` | 3 | — |
| `dxc-optimizely` | Platform | `optimizely` | `modern` | 3 | `PreToolUse` modern guard (`--explain`) · `optimizely-arch-reviewer` · 2 MCP |
| `dxc-optimizely-legacy` | Platform | `optimizely` | `legacy` | 3 | — |
| `dxc-umbraco` | Platform | `umbraco` | `modern` | 3 | `PreToolUse` modern guard (`--explain`) · `umbraco-arch-reviewer` · 2 MCP |
| `dxc-umbraco-legacy` | Platform | `umbraco` | `legacy` | 3 | — |
| `dxc-agentic-commerce` | Cross-Cutting | `universal` | `modern` | 3 | — |
| `dxc-composable-fe` | Cross-Cutting | `universal` | `modern` | 2 | — |
| `dxc-migration-data` | Cross-Cutting | `universal` | `universal` | 2 | — |
| `dxc-qa-launch-growth` | Cross-Cutting | `universal` | `universal` | 3 | `launch-readiness-auditor` |

## Modern vs. Legacy Symmetry & 16 Role + Generation Packs

Platform packs enforce strict modern/legacy/bridge naming symmetry and mutual `conflictsWith` boundaries so deprecated APIs never bleed into modern codebases:

| Platform | Modern Pack | Legacy Pack | Upgrade Bridge Pack |
| :--- | :--- | :--- | :--- |
| **Sitecore** | `sitecore` (SitecoreAI / XM Cloud) | `sitecore-legacy` (XP / XM 9–10.4) | `sitecore-migrate` (XP / JSS -> Content SDK) |
| **Optimizely** | `optimizely` (CMS 13 + Graph) | `optimizely-legacy` (CMS 12 + Find) | `optimizely-migrate` (CMS 12 -> CMS 13) |
| **Umbraco** | `umbraco` (Umbraco 17 Bellissima) | `umbraco-legacy` (Umbraco 13 LTS) | `umbraco-migrate` (AngularJS -> Lit) |

All 16 curated **Role + Generation Packs** (each enforcing the `atomic-secops` safety floor):

| Pack | Focus |
| :--- | :--- |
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

## CLI Commands & Quick Start

```bash
# Install dependencies
pnpm install

# Detect DXP platform, generation, EOL flags, and recommended pack
pnpm exec tsx packages/cli/src/cli.ts detect ./path/to/project

# Bootstrap a client-isolated workspace (.atomic-dx.json, .agents/plugins.json, AGENTS.md)
pnpm exec tsx packages/cli/src/cli.ts init-client acme-corp --pack sitecore --dir ./clients/acme-corp

# Compile canonical Atomic Design JSON to SitecoreAI, Optimizely CMS 13, Umbraco 17 & Gherkin
pnpm exec tsx packages/cli/src/cli.ts generate --model plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json --out ./generated --target all

# List all 16 Role+Generation packs & print 6-runtime install commands
pnpm exec tsx packages/cli/src/cli.ts packs
pnpm exec tsx packages/cli/src/cli.ts install-cmd --pack sitecore --target all

# Run executive Pass/Fail diagnostics (compile, security audit, evals)
pnpm exec tsx packages/cli/src/cli.ts doctor

# Build, compile 6 targets, audit security/SkillsBench, and evaluate Trigger F1 + drift
pnpm compile
pnpm audit:skills
pnpm eval:all

# Full CI gate (typecheck, build, compile, audit:skills, eval:all, verify)
pnpm test
```

## Benchmark Scorecard

<!-- SCORECARD:START -->
**Last evaluated:** 2026-11-28T17:55:13.136Z | **Mode:** `deterministic` | **Trigger F1:** 100.0% | **Tasks:** 43/43 | **Collisions:** 0 | **Drift Flags:** 0

| Plugin | Skills | Trigger Recall | Precision | F1 | Tasks | Baseline -> Current (Delta) | Drift |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `atomic-core` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 50.0% -> 94.0% (+44.0%) | healthy |
| `atomic-secops` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 42.7% -> 96.3% (+53.7%) | healthy |
| `dxc-agentic-commerce` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 40.3% -> 92.3% (+52.0%) | healthy |
| `dxc-ba-delivery` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 52.0% -> 93.7% (+41.7%) | healthy |
| `dxc-composable-fe` | 2 | 100.0% | 100.0% | 100.0% | 2/2 | 49.5% -> 93.5% (+44.0%) | healthy |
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

## 3-Tab DXC Command Center

Open [benchmarks/scorecard.html](benchmarks/scorecard.html) (zero build step, offline-ready, dark/light mode) to explore:
1. **Eval Scorecard & Hallucination Cliff:** KPI strip, Baseline vs. With-Skill pass@1 uplift, Platform/Generation/Drift filters, Collision monitor, Markdown summary copy, and CSV export.
2. **Role + Generation Pack Explorer:** Interactive browser across all 16 packs (synced via `PACKS_DATA`), showing included plugins, `atomic-secops` floor status, `conflictsWith` isolation, and 1-click install commands across all 6 runtimes.
3. **Cross-DXP Atomic Codegen Preview:** Interactive side-by-side preview of `atomic-content-model.json` compiled into SitecoreAI Content SDK 1.x TSX + SCS, Optimizely CMS 13 `.NET 10` C# + Graph, Umbraco 17 LTS uSync XML + Bellissima Lit, and BA/QA Gherkin.

## Multi-Target Distribution

Every plugin authored in `plugins/**/plugin.canonical.json` compiles deterministically into `dist/`:
1. `dist/skills-sh/` — [skills.sh](https://skills.sh) portable AAIF skill bundles
2. `dist/antigravity/` — Google Antigravity plugins (`plugin.json`, `hooks.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/`, `agents/`)
3. `dist/claude-code/` — Claude Code marketplace & `${CLAUDE_PLUGIN_ROOT}` plugins
4. `dist/cursor/` — Cursor marketplace, `.mdc` rules, skills & MCP config
5. `dist/codex/` — OpenAI Codex `.agents/plugins/` marketplace & `extensions.com.openai` manifests
6. `dist/gemini-cli/` — Gemini CLI `gemini-extension.json` & `.agents/skills/` bundles

See [CONTRIBUTING.md](CONTRIBUTING.md) and [LICENSE](LICENSE).
