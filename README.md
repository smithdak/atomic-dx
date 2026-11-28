# atomic-dx

**Skills-First Enterprise DXC Foundry for Sitecore, Optimizely, Umbraco, Azure/AI, and Agentic Commerce — 1 Principal FDE + 49 Progressive Skills + 3 Isolation Boundaries.**

`17 Plugins · 49 Skills · 4 Agents (1+3) · 19 Packs · 6 Runtimes · 100% Trigger F1 · MIT`

---

## Why `atomic-dx`

- **1 Principal FDE + 3 Isolation Boundaries (Not a 17-Agent Org Chart):** One continuous `@principal-fde` loop loads only 2–3 progressive `SKILL.md` workflows per phase across 17 plugins (49 skills), delegating strictly across 3 isolation boundaries (`@estate-scout`, `@secops-auditor`, `@independent-reviewer`) to avoid lossy handoffs and cut token/latency overhead by 2x–5x.
- **Deterministic Modern/Legacy & Client Isolation:** Four `--explain`-capable `PreToolUse` hooks and mutual `conflictsWith` packs prevent legacy APIs (`@sitecore-jss/*`, `EPiServer.Find`, `angular.module('umbraco')`) from bleeding into modern cloud/LTS codebases while enforcing `.atomic-dx.json` client isolation and PCI/PII blocks.
- **Single-Model Cross-DXP Codegen & 6-Target Compilation:** Compiles one `atomic-content-model.json` into SitecoreAI Content SDK 1.x, Optimizely CMS 13 (`.NET 10`) + Graph, Umbraco 17 LTS Bellissima, and Gherkin QA specs—and compiles canonical plugins into Antigravity, Claude Code, Cursor, Codex, Gemini CLI, and `skills.sh`.

```mermaid
flowchart LR
  H["Human Operator<br/>(Approval Gates)"] --> FDE["principal-fde (main-loop)<br/>49 Progressive Skills · @atomic-dx/mcp-server<br/>atomic-codegen · 4 PreToolUse Hooks"]
  FDE -->|context-quarantine| ES["estate-scout<br/>(read-only discovery)"]
  FDE -->|adversarial-security| SA["secops-auditor<br/>(read-only SecOps/PCI)"]
  FDE -->|independent-review| IR["independent-reviewer<br/>(read-only arch & launch gate)"]
```

| Agent | Isolation Boundary | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `@principal-fde` | `main-loop` | Read / Write / Edit / Run | Continuous delivery loop loading 2–3 progressive skills per phase |
| `@estate-scout` | `context-quarantine` | Read-only | High-noise legacy repo, 100k+ URL crawl, and RFP discovery |
| `@secops-auditor` | `adversarial-security` | Read-only | `.atomic-dx.json` client isolation, PCI/PII, and ToxicSkills audit |
| `@independent-reviewer` | `independent-review` | Read-only | Fresh-eyes architecture, WCAG 2.2 AA, AEO/GEO, CWV, and go-live gate |

## 60-Second Quickstart

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Detect DXP platform, generation, EOL exposure & recommended pack
pnpm exec tsx packages/cli/src/cli.ts detect ./benchmarks/fixtures/sitecore-ai-content-sdk

# 3. Compile 1 canonical Atomic Design model -> SitecoreAI, Optimizely CMS 13, Umbraco 17 & Gherkin
pnpm generate -- --model plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json --out ./generated --target all

# 4. Plan a phase-by-phase 1+3 Skills-First execution workflow with human approval gates
pnpm delegate -- rfp-to-proposal --client meridian --platform sitecore
```

See [docs/quickstart.md](docs/quickstart.md) for prerequisites (`Node >= 20`, `pnpm >= 12`), `init-client`, `team`, `doctor`, `install-cmd`, `@atomic-dx/mcp-server`, and full 6-runtime setup.

## Platform Coverage & Capabilities

| Pillar | What `atomic-dx` Ships |
| :--- | :--- |
| **1+3 Frontier Agents** | `principal-fde` (`main-loop`) + 3 read-only isolation boundaries (`estate-scout`, `secops-auditor`, `independent-reviewer`) |
| **Modern + Legacy DXP** | **Sitecore** (SitecoreAI Content SDK 1.x vs XP 9–10.4), **Optimizely** (CMS 13/Graph vs CMS 12/Find), **Umbraco** (17 LTS Bellissima vs 13 EOL) + migration bridges |
| **Enterprise Scope** | Agentic Commerce (UCP/ACP/MCP), B2B PunchOut/LTL/Tax, Next.js Edge FE, Azure/Databricks/Coveo AI, 24x7 Managed Ops QBRs |
| **19 Packs · 6 Runtimes** | Role+Generation packs enforced by `atomic-secops`; compiles to Antigravity, Claude Code, Cursor, Codex, Gemini CLI & `skills.sh` |
| **MCP + 14-Check Gate** | Bundled `@atomic-dx/mcp-server` (6 tools, 4 resources) + `pnpm test` (`typecheck`, `build`, `compile`, `audit:skills`, `eval:all`, `verify`) |

## 5 Engagement Playbooks & 4-Tab Command Center

- **Engagement Playbooks (`playbooks/*.json`):** `rfp-to-proposal`, `legacy-eol-modernization`, `multi-brand-b2b-commerce`, `azure-data-ai-search`, and `managed-ops-qbr` — each maps phases to `1+3` isolation boundaries, progressive skills, verifier scripts, and human approval gates.
- **4-Tab Command Center ([benchmarks/scorecard.html](benchmarks/scorecard.html)):** Offline-ready interactive UI with **Eval Scorecard & Hallucination Cliff**, **19-Pack Explorer**, **Cross-DXP Atomic Codegen Preview**, and **Principal FDE & Execution Studio**.
- **6-Target Compilation (`dist/`):** Single-source `plugin.canonical.json` manifests compile deterministically into `skills-sh`, `antigravity`, `claude-code`, `cursor`, `codex`, and `gemini-cli` alongside `registry.json` and `packs.json`.

## Go Deeper by Role

| Guide | Audience | What You Get |
| :--- | :--- | :--- |
| [docs/quickstart.md](docs/quickstart.md) | Operators & Engineers | 5-minute walkthrough, CLI reference, 6-runtime install, and MCP wiring |
| [docs/executive-overview.md](docs/executive-overview.md) | Partners, CTOs & Practice Leads | Business outcomes, ROI case, 1+3 model vs. legacy agency stacks |
| [docs/architecture.md](docs/architecture.md) | Principal Architects | 5-strata blueprint, modern/legacy separation, Cross-DXP codegen, `--explain` hooks, 6-target compiler |
| [docs/catalog.md](docs/catalog.md) | Delivery & Platform Leads | Complete index of 4 agents, 17 plugins, 49 skills, 19 packs, 5 playbooks, and 6 MCP tools |
| [docs/security-and-evals.md](docs/security-and-evals.md) | CISOs & AI Reliability Leads | `.atomic-dx.json` isolation, ToxicSkills/DDIPE scanner, Trigger F1, SkillShift drift & 14-check gate |
| [docs/gtm-positioning.md](docs/gtm-positioning.md) | GTM & Practice Enablement | Positioning matrix, technical narratives, 3-minute live demo script, and launch templates |
| [traces/fortune500-replatform-trace.md](traces/fortune500-replatform-trace.md) | Engineering & Delivery Teams | End-to-end Fortune 500 Sitecore Legacy to SitecoreAI + B2B Commerce execution trace |
| [benchmarks/scorecard.html](benchmarks/scorecard.html) | Everyone | 4-tab interactive Command Center (Scorecard, 19-Pack Explorer, Codegen Preview, 1+3 Studio) |

## Live Verified Scorecard

<details>
<summary>View Live 17-Plugin Benchmark Scorecard (100.0% Trigger F1 · 49/49 Tasks · 0 Collisions)</summary>

<!-- SCORECARD:START -->
**Last evaluated:** 2026-11-28T19:14:15.980Z | **Mode:** `deterministic` | **Trigger F1:** 100.0% | **Tasks:** 49/49 | **Collisions:** 0 | **Drift Flags:** 0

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

</details>

---

See [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and [LICENSE](LICENSE).
