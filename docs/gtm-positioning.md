# Go-To-Market Positioning & Launch Playbook

Zero-hype technical positioning, core architectural narratives, a live 3-minute terminal + scorecard demo script, and ready-to-publish launch templates for `atomic-dx`.

---

## 1. Audience Messaging Matrix

| Audience | Primary Pain Point | Core `atomic-dx` Proof Point | Primary Entry Command / Artifact |
| :--- | :--- | :--- | :--- |
| **Managing Partners & Agency CTOs** | Margin compression from 15-person delivery pods, slow RFP-to-SOW turnarounds, and single-platform lock-in across client accounts. | **1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries** compresses multi-week discovery/scaffolding into hours across Sitecore, Optimizely, Umbraco, Commerce, Azure/AI, and Managed Ops. | `pnpm delegate -- rfp-to-proposal` + [`executive-overview.md`](./executive-overview.md) |
| **DXP Solution Architects (Sitecore / Optimizely / Umbraco)** | Unassisted coding agents mix `Sitecore.Mvc` into XM Cloud, `EPiServer.Find` into CMS 13, or AngularJS `App_Plugins` into Umbraco 17 Bellissima. | Deterministic **`detect`**, mutual **`conflictsWith`** pack boundaries, **`PreToolUse`** anti-legacy hooks with `--explain`, and **Cross-DXP Atomic Codegen** from one canonical schema. | `atomic-dx detect` + `atomic-dx generate` |
| **Principal AI Engineers & FDE Leads** | Multi-persona agent frameworks suffer lossy telephone-game handoffs, 5x context bloat, and unverified prompt drift across model upgrades. | **Skills-First `1 + 3` architecture** keeps execution in `@principal-fde`, loads 2–3 skills per phase, and enforces **100.0% Trigger F1**, **0 collisions**, and **SkillShift drift checks**. | [`benchmarks/scorecard.html`](../benchmarks/scorecard.html) + `pnpm eval:all` |
| **Enterprise CISOs & Security Governance** | Multi-client agency laptops risk sibling repo traversal, `.env`/SSH leakage, Toxic-Flow skill trifectas, and raw PANs in agentic checkout prompts. | **`atomic-dx init-client`** enforces `.atomic-dx.json` (`strictClientIsolation: true`) via **`atomic-secops`** `PreToolUse` hooks, plus read-only **`@secops-auditor`** adversarial gates. | `atomic-dx init-client` + `pnpm audit:skills` |

---

## 2. Two High-Signal Technical Narratives

### Narrative 1: The 2026 Enterprise DXP Hallucination Cliff

Enterprise CMS and commerce stacks underwent a simultaneous generational break between 2024 and 2026:

1. **Sitecore:** Legacy XP/XM 9–10.4 (`net48`, Helix, `Sitecore.Mvc`, `Glass.Mapper`, `@sitecore-jss`) vs. modern **SitecoreAI / XM Cloud** (`@sitecore-content-sdk/nextjs` 1.x+, Next.js App Router, Experience Edge, Developer/Marketer MCP).
2. **Optimizely:** Legacy CMS 11/12 (`EPiServer.Find`, `BinaryFormatter`, `net48`/`net8.0`, Commerce 14) vs. modern **Optimizely CMS 13 / SaaS CMS** (`.NET 10`, Visual Builder, mandatory **Optimizely Graph**, `System.Text.Json`, Commerce Connect 15, Mark AI).
3. **Umbraco:** Legacy Umbraco 8/10/13 LTS (AngularJS `angular.module('umbraco')` `App_Plugins`, `package.manifest`, `net8.0` EOL) vs. modern **Umbraco 17 LTS** (`.NET 10`, **Bellissima** Lit + TypeScript `UmbLitElement`, `umbraco-package.json`, Content Delivery API, Umbraco Compose).

Because frontier LLM training corpora are overwhelmingly saturated with pre-2025 tutorials, unassisted agents hit a **hallucination cliff**: baseline task pass@1 in [`benchmarks/scorecard.json`](../benchmarks/scorecard.json) sits at **35.0%** on Sitecore, **40.7%–45.0%** on Optimizely, and **47.7%–50.7%** on Umbraco—frequently emitting deprecated APIs that fail compilation or break upgrade boundaries.

**How `atomic-dx` closes the cliff deterministically:**
- **Generation Detection (`atomic-dx detect`):** Inspects `.sln`, `.csproj` TFMs (`net48`, `net8.0`, `net10.0`), `packages.config`, `package.json`, and `App_Plugins` before writing a line of code.
- **Mutual `conflictsWith` Pack Isolation:** Installing `sitecore` (`dxc-sitecore`) physically prevents `sitecore-legacy` (`dxc-sitecore-legacy`) from loading in the same client workspace—mirrored identically for `optimizely` and `umbraco`.
- **AX-Recoverable `PreToolUse` Hooks:** `guard-modern-sitecore.mjs`, `guard-modern-optimizely.mjs`, and `guard-modern-umbraco.mjs` intercept legacy imports before tool execution and return structured `--explain` remediation JSON.
- **Measurable Uplift:** Paired with progressive `SKILL.md` workflows and deterministic `.mjs` verifiers, pass@1 rises to **85.0%–96.3%** across all **49/49** evaluation tasks with **0 cross-catalog collisions**.

### Narrative 2: Why We Killed Our 17-Agent Org Chart

Early multi-agent consulting toolkits mirrored Conway's Law: one subagent persona per agency title (`strategy`, `ux`, `ba`, `sitecore`, `optimizely`, `umbraco`, `commerce`, `frontend`, `cloud`, `sre`, `qa`, and more). In production, that topology failed on two hard engineering constraints:

1. **The Telephone-Game Penalty:** Enterprise DXP invariants cross boundaries constantly—a Figma token change impacts Atomic schema cardinality, Gherkin acceptance criteria, Next.js `cacheTag` keys, OrderCloud buyer-group pricing, and WCAG 2.2 AA contrast. Serializing lossy summaries across 12+ separate agent context windows drops edge cases at every hop.
2. **Context & Latency Tax:** Spawning a fresh subagent per phase forces each persona to re-read workspace files and duplicate tool discovery, multiplying token burn and latency by **2x–5x** without improving code quality.

**The Skills-First `1 + 3` Thesis:**
- **Skills are cheap; subagents are isolation boundaries.** Progressive `SKILL.md` files (kept under `SkillsBench` token budgets via `pnpm audit:skills`) load 2–3 workflows on demand inside **one continuous `@principal-fde` loop**, preserving 100% of architectural context.
- **Subagents exist strictly for structural isolation—never role-play:**
  - **`@estate-scout`** (`context-quarantine`): keeps raw 100k-URL crawls, legacy `.sln` inventories, and 100-page RFPs out of the main context window.
  - **`@secops-auditor`** (`adversarial-security`): independently audits client isolation, PCI/PII egress, and Toxic-Flow rules with read-only tools.
  - **`@independent-reviewer`** (`independent-review`): grades PRs, DXP generation purity, CWV, WCAG 2.2 AA, and cutover parity with zero confirmation bias.

---

## 3. 3-Minute Live Demo Script

Run directly from the repository root (`atomic-dx`) in a clean terminal alongside a browser tab open to [`benchmarks/scorecard.html`](../benchmarks/scorecard.html):

| Time | Step | Exact Command | Operator Talking Point |
| :--- | :--- | :--- | :--- |
| **0:00–0:35** | **1. Estate Detection (`detect`)** | `pnpm exec tsx packages/cli/src/cli.ts detect benchmarks/fixtures/sitecore-xp-10-4` | *"Before an agent touches a legacy repo, `detect` inspects TFMs, packages, and EOL flags deterministically—classifying this estate as `sitecore` / `legacy` and recommending `sitecore-legacy` instead of letting an LLM guess."* |
| **0:35–1:10** | **2. Client Isolation (`init-client`)** | `pnpm exec tsx packages/cli/src/cli.ts init-client meridian-demo --pack sitecore --dir ./clients/meridian-demo --runtime all` | *"For the clean-room SitecoreAI target, `init-client` scaffolds `.atomic-dx.json` with `strictClientIsolation: true`, `.agents/plugins.json`, and `AGENTS.md`. Our `atomic-secops` `PreToolUse` hook blocks sibling-client traversal, `.env`/SSH reads, and raw card numbers on every tool call."* |
| **1:10–1:50** | **3. Cross-DXP Codegen (`generate`)** | `pnpm exec tsx packages/cli/src/cli.ts generate --model plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json --out ./clients/meridian-demo/generated --target all` | *"Instead of translating Figma specs into three CMS codebases by hand, `generate` compiles one canonical Atomic Design JSON into SitecoreAI Content SDK 1.x TSX + SCS, Optimizely CMS 13 `.NET 10` C# + Graph, Umbraco 17 uSync + Bellissima Lit, and Gherkin QA specs."* |
| **1:50–2:25** | **4. Playbook Delegation (`delegate`)** | `pnpm delegate -- legacy-eol-modernization --client meridian-demo --platform sitecore` | *"Now `delegate` synthesizes the exact 6-phase `1 + 3` execution plan: `@estate-scout` quarantines legacy noise, `@secops-auditor` locks isolation, `@principal-fde` runs clean-room codegen and 100k+ URL 301 parity in parallel, and `@independent-reviewer` gates DNS cutover behind human approval."* |
| **2:25–3:00** | **5. Command Center (`scorecard.html`)** | Open [`benchmarks/scorecard.html`](../benchmarks/scorecard.html) | *"Every skill is backed by deterministic evals: 100.0% Trigger F1, 0 collisions, 49/49 tasks passing, and +41 to +54pp pass@1 uplift across all 17 plugins—plus interactive tabs for the 19 Packs, Codegen Preview, and Execution Studio."* |

*(Clean up the demo directory afterward with `rm -rf ./clients/meridian-demo` if running in a live repo.)*

---

## 4. Launch Copy Templates

### Template A: GitHub Release Notes (`v1.0.0`)

```markdown
## atomic-dx v1.0.0 — Skills-First 1+3 Enterprise DXP Agency Spine

`atomic-dx` is a multi-runtime enterprise DX & DXP plugin suite for **Sitecore**, **Optimizely**, **Umbraco** (Modern, Legacy, and Upgrade Bridges), **Agentic Commerce (UCP/ACP/MCP)**, **Composable Next.js Frontends**, **Azure/Databricks/Coveo AI**, and **24x7 Managed SRE Ops**.

### Highlights
- **Skills-First `1 + 3` Architecture:** 1 `@principal-fde` continuous execution loop loading **49 progressive skills** across **17 modular plugins**, paired with 3 strict isolation boundaries (`@estate-scout`, `@secops-auditor`, `@independent-reviewer`).
- **19 Role + Generation Packs (`packs.json`):** Strict mutual `conflictsWith` isolation between modern and legacy stacks (`sitecore` vs `sitecore-legacy`, `optimizely` vs `optimizely-legacy`, `umbraco` vs `umbraco-legacy`), all floored by `atomic-secops`.
- **Cross-DXP Atomic Codegen (`atomic-dx generate`):** Single canonical `atomic-content-model.json` compiled deterministically into SitecoreAI Content SDK 1.x, Optimizely CMS 13 `.NET 10` + Graph, Umbraco 17 Bellissima + uSync, and Gherkin QA specs.
- **5 Engagement Execution Playbooks (`atomic-dx delegate`):** Deterministic phase graphs with parallel tracks, `.mjs` verifier commands, and Human Operator Approval Gates across `rfp-to-proposal`, `legacy-eol-modernization`, `multi-brand-b2b-commerce`, `azure-data-ai-search`, and `managed-ops-qbr`.
- **Bundled `@atomic-dx/mcp-server`:** Zero-dependency stdio JSON-RPC 2.0 MCP server (`2025-11-25`) exposing 6 tools and 4 resources.
- **6 Compiled Runtime Targets:** `dist/{skills-sh,antigravity,claude-code,cursor,codex,gemini-cli}`.
- **Verified Quality Gate (`pnpm test`):** 100.0% Trigger F1, 0 cross-catalog collisions, 49/49 deterministic tasks passing, and 0 SkillShift drift flags.
```

### Template B: LinkedIn Technical Announcement Post

```text
Unassisted LLMs hit a wall on 2026 enterprise DXP stacks. Ask a generic coding agent for SitecoreAI, Optimizely CMS 13, or Umbraco 17 code and it routinely hallucinates Sitecore.Mvc, EPiServer.Find, or AngularJS App_Plugins—and multi-persona "17-agent org charts" just burn tokens playing telephone across lossy handoffs.

We built atomic-dx around a different architecture: 1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries.

Here is what actually works in production:
1. Context Continuity over Role-Play: One `@principal-fde` loop holds client invariants end-to-end and loads only 2–3 SkillsBench-budgeted `SKILL.md` modules per phase.
2. Subagents Strictly as Isolation Boundaries: `@estate-scout` quarantines 100k-URL crawls and legacy codebases; `@secops-auditor` runs adversarial PCI/PII & Toxic-Flow checks; `@independent-reviewer` gates WCAG 2.2 AA, CWV, and go-live readiness with zero confirmation bias.
3. Deterministic Guardrails & Cross-DXP Codegen: `atomic-dx detect` classifies TFMs/EOL cliffs, `PreToolUse` hooks block stale legacy APIs with `--explain` JSON recovery, and `atomic-dx generate` compiles one canonical Atomic Design JSON into SitecoreAI Content SDK 1.x, Optimizely CMS 13 (.NET 10), Umbraco 17 Bellissima, and Gherkin AC.
4. Measured, Not Assumed: 17 plugins, 49 skills, 19 packs, 5 playbooks, 6 compiled targets (skills.sh, Antigravity, Claude Code, Cursor, Codex, Gemini CLI), 100.0% Trigger F1, and +41 to +54pp pass@1 uplift over baseline.

Repo + interactive 4-tab Command Center (`benchmarks/scorecard.html`) are open for engineering teams and DXP practices.
```

### Template C: Internal Agency Practice Rollout One-Pager

```markdown
# Practice Rollout Brief: Adopting `atomic-dx` Across Client Engagements

## Objective
Standardize discovery, architecture, Cross-DXP codegen, SecOps client isolation, and launch verification on `atomic-dx` so lean FDE pods deliver Sitecore, Optimizely, Umbraco, Commerce, Cloud/AI, and Managed Ops engagements with deterministic quality gates.

## Day-1 Engagement Checklist (Every Client Pod)
1. **Detect Legacy vs. Modern Estate:** Run `atomic-dx detect <client-repo>` before scoping or generating code; lock the recommended modern, legacy, or bridge pack.
2. **Bootstrap Client Isolation:** Run `atomic-dx init-client <client-slug> --pack <pack-id> --dir ./clients/<client-slug>` to enforce `.atomic-dx.json` (`strictClientIsolation: true`) and `atomic-secops` `PreToolUse` boundaries.
3. **Plan via Playbooks:** Run `atomic-dx delegate <playbook-id> --client <client-slug>` (`rfp-to-proposal`, `legacy-eol-modernization`, `multi-brand-b2b-commerce`, `azure-data-ai-search`, or `managed-ops-qbr`) and record the 2 Human Operator Approval Gates in SteerCo notes.
4. **Compile from Canonical Contracts:** Maintain one client `atomic-content-model.json` and run `atomic-dx generate` for DXP schemas and Gherkin AC rather than hand-authoring divergent field models.
5. **Gate Every Cutover & QBR:** Require `@secops-auditor` clearance and `@independent-reviewer` `PASS` before DNS switch, and run `pnpm test` on any internal skill or hook contributions.
```
