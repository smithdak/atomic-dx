# Architecture: 1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries

[README](../README.md) · [Quickstart](./quickstart.md) · **Architecture** · [Catalog](./catalog.md) · [Security & Evals](./security-and-evals.md)

This document explains the structural design of `atomic-dx`: its 5-strata architecture, why the **1+3 Skills-First model** outperforms multi-persona agent org charts, how modern and legacy DXP generations remain strictly isolated, and how the Cross-DXP code generator, `--explain` hooks, and 6-target compiler work.

---

## 1. The 5-Strata Agency Architecture

```mermaid
flowchart TB
  S5["STRATUM 5: 6-Target Compiler, @atomic-dx/mcp-server (6 Tools, 4 Resources) & 14-Check Gate"]
  S4["STRATUM 4: Cross-Cutting, Cloud/AI & Managed Ops<br/>dxc-agentic-commerce · dxc-composable-fe · dxc-migration-data · dxc-qa-launch-growth · dxc-cloud-data-ai · dxc-managed-ops"]
  S3["STRATUM 3: Platform + Generation Packs (Mutual conflictsWith Isolation)<br/>Modern: dxc-sitecore, dxc-optimizely, dxc-umbraco | Legacy: dxc-sitecore-legacy, dxc-optimizely-legacy, dxc-umbraco-legacy"]
  S2["STRATUM 2: Team Lifecycle, 5 Execution Playbooks & Canonical JSON Schemas<br/>dxc-strategy-presales -> dxc-ux-design-systems -> dxc-ba-delivery | playbooks/*.json | schemas/*.schema.json"]
  S1["STRATUM 1: Core Command, SecOps & 3 Isolation Boundaries<br/>principal-fde (main-loop) | estate-scout (context-quarantine) | secops-auditor (adversarial-security) | independent-reviewer (independent-review)"]

  S1 --> S2 --> S3 --> S4 --> S5
```

Every layer separates concerns cleanly:
- **Stratum 1** anchors execution safety (`atomic-core`, `atomic-secops`) and defines the exact 4-agent topology enforced by `scripts/verify-repo.mjs` Checks 9 and 11.
- **Stratum 2** models client discovery, Atomic Design schema contracts (`schemas/atomic-content-model.schema.json`), BA/QA governance, and deterministic multi-phase playbooks (`playbooks/*.json`).
- **Stratum 3** isolates platform APIs by both vendor and generation so deprecated frameworks never contaminate modern cloud builds.
- **Stratum 4** provides cross-DXP capabilities: Agentic Commerce (UCP/ACP/MCP), composable Next.js storefronts, 100k+ URL ETL & redirect parity, WCAG/AEO/CWV gates, Azure/Databricks/Coveo AI, and 24x7 Managed SRE Ops.
- **Stratum 5** compiles canonical manifests into 6 IDE/CLI distributions (`dist/`), serves live planning/codegen over stdio JSON-RPC 2.0 (`packages/mcp-server`), and enforces repository invariants (`pnpm test`).

---

## 2. Why 1+3 Beats Conway's Law 17-Agent Org Charts

Conventional multi-agent suites mirror consulting org charts by spawning 15–20 role-playing persona subagents (one agent per job title). On frontier reasoning models, persona proliferation introduces three measurable failure modes:

1. **Telephone-game context loss:** When strategy, UX schema, DXP backend, B2B commerce, and QA invariants pass through serialized handoff summaries between 17 separate context windows, field constraints, accessibility contracts, and edge-case decisions silently drop.
2. **2x–5x token and latency bloat:** Every spawned subagent re-reads the workspace, re-parses schemas, and burns tokens establishing role identity.
3. **Weakened review integrity:** Role-playing personas inside the same prompt often exhibit confirmation bias rather than genuine separation of duties.

`atomic-dx` replaces persona org charts with **1 Primary Execution Loop + 49 Progressive Skills + 3 Structural Isolation Boundaries**:

| Agent | Plugin | Isolation Boundary | Tool Access | Architectural Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `principal-fde` | `atomic-core` | `main-loop` | Read / Write / Edit / Run | Holds full client context end-to-end; dynamically loads only the **2–3 `SKILL.md` workflows** needed for the active phase; invokes `@atomic-dx/mcp-server` and `PreToolUse` recovery; pauses at human approval gates. |
| `estate-scout` | `dxc-migration-data` | `context-quarantine` | Read-only (`read_file`, `run_command`) | Isolates high-noise discovery (legacy XP/CMS 12/Umbraco 13 codebases, 100k+ URL crawls, dense RFPs) outside the main context window and returns compact JSON dossiers. |
| `secops-auditor` | `atomic-secops` | `adversarial-security` | Read-only (`read_file`, `run_command`) | Audits `.atomic-dx.json` client workspace confinement, PCI/PII egress, ToxicSkills/DDIPE hygiene, and UCP/ACP payment guardrails without sharing author context. |
| `independent-reviewer` | `dxc-qa-launch-growth` | `independent-review` | Read-only (`read_file`, `run_command`) | Fresh-eyes principal critic for architecture, PRs, modern/legacy DXP compliance, WCAG 2.2 AA, AEO/GEO, CWV, and go-live gates (`PASS` / `CONDITIONAL` / `BLOCK`). |

### Playbook Delegation Engine (`planDelegation`)

`packages/compiler/src/delegate.ts` powers both `atomic-dx delegate` and the `atomic_plan_delegation` MCP tool:
- Matches `playbookId` or scores free-text objectives against each playbook's `triggerKeywords`, `id`, `title`, and `summary`.
- Injects platform- and generation-specific skills (for example `sitecore-content-sdk-arch` + `sitecore-mcp-orchestrator` for modern Sitecore, or `sitecore-xp-eol-triage` + `sitecore-xp-helix-maint` for legacy XP) into `principal-fde` phases.
- Resolves `recommendedPacks` and computes `excludedConflictingPlugins` via `conflictsWith` so legacy and modern plugins never co-exist in a single plan.
- Preserves `parallelWith` concurrency metadata, executable `verifierCommand` checks, and `humanApprovalGate` checkpoints.

---

## 3. Modern vs. Legacy Generation Separation

LLMs trained on older enterprise CMS corpora frequently hallucinate deprecated APIs into modern greenfield projects (for example emitting `@sitecore-jss/*` in SitecoreAI, `EPiServer.Find` in Optimizely CMS 13, or AngularJS `package.manifest` in Umbraco 17). `atomic-dx` eliminates cross-generation bleed at three layers: **canonical `conflictsWith` declarations**, **curated packs**, and **deterministic `PreToolUse` hooks**.

| DXP Platform | Modern Pack & Stack | Legacy Pack & Stack | Upgrade Bridge Pack |
| :--- | :--- | :--- | :--- |
| **Sitecore** | `sitecore` (`dxc-sitecore`): SitecoreAI / XM Cloud, `@sitecore-content-sdk/nextjs` 1.x+, App Router RSC, SCS | `sitecore-legacy` (`dxc-sitecore-legacy`): XP / XM 9–10.4 (`net48`), Helix, MVC, SXA, `@sitecore-jss/*` | `sitecore-migrate`: `dxc-migration-data` + `dxc-sitecore-legacy` -> Content SDK 1.x target |
| **Optimizely** | `optimizely` (`dxc-optimizely`): CMS 13 (`.NET 10`), Optimizely Graph, Commerce Connect 15, `System.Text.Json` | `optimizely-legacy` (`dxc-optimizely-legacy`): CMS 11–12 (`net8.0`), `EPiServer.Find`, Commerce 14 | `optimizely-migrate`: `dxc-migration-data` + `dxc-optimizely-legacy` -> CMS 13 / Graph target |
| **Umbraco** | `umbraco` (`dxc-umbraco`): Umbraco 17 LTS (`.NET 10`), Bellissima Lit (`UmbLitElement`), `umbraco-package.json`, uSync v17, Delivery API | `umbraco-legacy` (`dxc-umbraco-legacy`): Umbraco 8 / 10 / 13 LTS (`net8.0`), AngularJS `App_Plugins`, `package.manifest` | `umbraco-migrate`: `dxc-migration-data` + `dxc-umbraco-legacy` -> Bellissima Lit target |

Every platform pack automatically includes `atomic-secops` as its baseline security floor (`packages/compiler/src/packs.ts`).

---

## 4. Cross-DXP Atomic Codegen (`@atomic-dx/atomic-codegen`)

`packages/atomic-codegen` validates a single canonical `atomic-content-model.json` (`schemaVersion: "1.0.0"`, entities categorized by `atomicLevel`: `atom | molecule | organism | template | page`, typed fields, variants, `accessibility.wcagLevel`, `qaAcceptanceCriteria`, and `platformHints`) and deterministically generates LF-normalized artifacts for 4 targets:

| Target (`--target`) | Emitted Directory & Files | Modern APIs & Standards Enforced |
| :--- | :--- | :--- |
| `sitecore` | `sitecore/types/atomic-fields.ts`<br/>`sitecore/components/<Pascal>.tsx`<br/>`sitecore/serialization/atomic-model.module.json` | `@sitecore-content-sdk/nextjs` typed fields (`RichTextField`, `ImageField`, `LinkField`), React Server Components, Sitecore Content Serialization (SCS) module JSON. Zero `@sitecore-jss/*`. |
| `optimizely` | `optimizely/Models/<Pascal>.cs`<br/>`optimizely/Graph/<Pascal>.graphql` | `.NET 10` C# `[ContentType]` (`PageData` / `BlockData`), `System.Text.Json` `[JsonPropertyName]`, deterministic UUIDs, Optimizely Graph fragments & localized queries. Zero `EPiServer.Find`. |
| `umbraco` | `umbraco/uSync/v17/ContentTypes/<id>.config`<br/>`umbraco/bellissima/<kebab>.element.ts`<br/>`umbraco/delivery-api/types.ts` | Umbraco 17 uSync XML (`IsElement`, compositions, culture variation), `UmbLitElement` Web Components (`@customElement`, `<uui-box>`), Delivery API TypeScript interfaces. Zero `angular.module`. |
| `gherkin` | `gherkin/features/<kebab>.feature` | Executable Gherkin scenarios for required-field validation, WCAG accessibility & ARIA requirements, QA acceptance criteria, visual variants, and multi-locale matrix outlines. |

---

## 5. AX Recoverability Standard (`--explain` Hooks)

Rather than failing opaquely when an agent attempts an unsafe or cross-generation edit, all four `PreToolUse` hooks follow the **Agent Experience (AX) Recoverability Standard**:

| Plugin | Hook Script | Guarded Invariants & `--explain` Codes |
| :--- | :--- | :--- |
| `atomic-secops` | `plugins/core/atomic-secops/hooks/client-isolation-guard.mjs` | `SECOPS_SENSITIVE_FILE`, `SECOPS_LIVE_CREDENTIAL`, `SECOPS_RAW_PAN`, `SECOPS_WORKSPACE_ESCAPE` |
| `dxc-sitecore` | `plugins/platforms/sitecore/dxc-sitecore/hooks/guard-modern-sitecore.mjs` | `SITECORE_LEGACY_JSS_BLOCKED`, `SITECORE_LEGACY_MVC_BLOCKED`, `SITECORE_LEGACY_GLASS_BLOCKED` |
| `dxc-optimizely` | `plugins/platforms/optimizely/dxc-optimizely/hooks/guard-modern-optimizely.mjs` | `OPTIMIZELY_LEGACY_FIND_BLOCKED`, `OPTIMIZELY_UNSAFE_BINARYFORMATTER`, `OPTIMIZELY_NEWTONSOFT_COMMERCE_BLOCKED`, `OPTIMIZELY_PCI_CARD_STORAGE_BLOCKED` |
| `dxc-umbraco` | `plugins/platforms/umbraco/dxc-umbraco/hooks/guard-modern-umbraco.mjs` | `UMBRACO_LEGACY_ANGULARJS_BLOCKED`, `UMBRACO_LEGACY_MANIFEST_BLOCKED` |

- **Standard mode:** Emits `{ "decision": "allow" }` or `{ "decision": "deny", "reason": "[CODE] ... Remediation: ... (Docs: ... | Alt Pack: ...)" }`.
- **`--explain` mode:** Emits structured JSON `{ decision, code, severity, message, remediation: { action, from, to, docs, alternativePack } }` (and `{ decision: "allow", code: "OK", severity: "info", ... }` when clean), allowing `principal-fde` to self-correct immediately on its next tool call.

---

## 6. 6-Target Compiler Internals (`@atomic-dx/compiler`)

Plugins are authored once in `plugins/<category>/<name>/plugin.canonical.json` and validated against `schemas/plugin.canonical.schema.json`. Running `pnpm compile` (`packages/compiler/src/compile.ts`) deterministically emits LF-normalized outputs across all 6 targets plus `registry.json` and `packs.json`:

1. **`dist/skills-sh/`** — Portable AAIF skill directories under `skills/<skill-name>/`.
2. **`dist/antigravity/`** — Per-plugin `plugin.json` (strictly filtered to Antigravity's allowlisted manifest keys), `hooks.json` (wrapped under `<plugin>-hooks` with integer second `timeout`), `mcp_config.json` (prefixed server keys), `rules/AGENTS.md`, `skills/`, and `agents/`.
3. **`dist/claude-code/`** — Root `.claude-plugin/marketplace.json` plus per-plugin `.claude-plugin/plugin.json`, `hooks/hooks.json` (rewriting `./hooks/` to `${CLAUDE_PLUGIN_ROOT}/hooks/`), `.mcp.json` (rewriting `./` args to `${CLAUDE_PLUGIN_ROOT}/`), `skills/`, and `agents/`.
4. **`dist/cursor/`** — Root `.cursor-plugin/marketplace.json` plus per-plugin `.cursor-plugin/plugin.json`, `.cursor/rules/<plugin>.mdc` (`alwaysApply: true`), `skills/`, `hooks/`, and `mcp.json`.
5. **`dist/codex/`** — Root `.agents/plugins/marketplace.json` plus per-plugin `plugin.json` with `extensions["com.openai"]` metadata (`platform`, `generation`, `supportedVersions`, `conflictsWith`, `roles`, `capabilities`), `skills/`, `hooks/`, and `.mcp.json`.
6. **`dist/gemini-cli/`** — Per-plugin `gemini-extension.json`, `GEMINI.md` context file, `assets/`, and `.agents/skills/<skill-name>/`.
