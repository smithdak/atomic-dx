# atomic-dx

**Enterprise Agentic DX & DXP Plugin Suite** for end-to-end delivery across **Sitecore**, **Optimizely**, and **Umbraco** (both **Modern** cloud/LTS and **Legacy** / upgrade bridges), **Atomic Design**, and **Agentic Commerce (UCP / ACP / MCP)**.

## What `atomic-dx` Solves

Enterprise DXP teams rarely work in greenfield isolation. A single organization often maintains:
- **Modern cloud-native DXPs:** SitecoreAI / XM Cloud (`@sitecore-content-sdk/nextjs`), Optimizely CMS 13 + Graph (`net10.0`), Umbraco 17 Bellissima (`net10.0` + Lit).
- **Legacy / LTS production estates:** Sitecore XP 10.x (`net48`, MVC / JSS), Optimizely CMS 12 + Search & Navigation (`EPiServer.Find`, `net8.0`), Umbraco 13 LTS (`App_Plugins` AngularJS).
- **Active upgrade programs:** Incremental migration bridges from legacy APIs, views, and backoffice extensions to modern equivalents without breaking live commerce or content governance.
- **Full-lifecycle delivery:** Shared vendor-neutral **Atomic Design** content models (`schemas/atomic-content-model.schema.json`) flowing from Strategy -> UX -> BA -> CMS Engineering -> QA, plus **Agentic Commerce** contracts (`schemas/commerce-contract.schema.json`) for B2B/B2C UCP, ACP, and MCP integrations.

## Role + Generation Packs

`atomic-dx` organizes plugins into 16 curated **Role + Generation Packs** with strict `conflictsWith` enforcement so legacy patterns never bleed into modern codebases (and vice versa):

| Pack | Focus |
| :--- | :--- |
| `strategy` | Discovery, domain modeling, content strategy, governance |
| `design` | Atomic Design systems, UX taxonomy, Figma/component contracts |
| `delivery` | BA acceptance criteria, QA verification, accessibility & release gates |
| `sitecore` | Modern SitecoreAI / XM Cloud + Content SDK |
| `sitecore-xp` | Legacy Sitecore XP 10.x (`net48`, MVC, Helix, JSS) |
| `sitecore-migrate` | Sitecore XP / JSS -> SitecoreAI Content SDK upgrade bridge |
| `optimizely` | Modern Optimizely CMS 13 + Optimizely Graph (`net10.0`) |
| `optimizely-legacy` | Legacy Optimizely CMS 12 + Find (`EPiServer.Find`, `net8.0`) |
| `optimizely-migrate` | Optimizely CMS 12 / Find -> CMS 13 / Graph upgrade bridge |
| `umbraco` | Modern Umbraco 17 Bellissima (`net10.0` + Lit Web Components) |
| `umbraco-legacy` | Legacy Umbraco 13 LTS (`net8.0` + AngularJS `App_Plugins`) |
| `umbraco-migrate` | Umbraco 13 AngularJS -> Umbraco 17 Bellissima upgrade bridge |
| `commerce` | Agentic Commerce (UCP, ACP, MCP) across B2B & B2C |
| `frontend` | Next.js / React / Lit / headless rendering & performance |
| `migration` | Cross-DXP migration & content-model parity toolkit |
| `launch-growth` | SEO, analytics, experimentation, production readiness |

## Quick Start

```bash
# Install dependencies
pnpm install

# Detect platform, generation, and recommended pack for an existing project
pnpm exec tsx packages/cli/src/cli.ts detect ./path/to/project

# Compile all canonical plugins into 6 IDE/CLI targets under dist/
pnpm compile

# Run SkillsBench, AAIF, portability, and toxic-flow security audits
pnpm audit:skills

# Run cross-catalog trigger F1, deterministic task checks, and drift evaluation
pnpm eval:all
```

## Benchmark Scorecard

<!-- SCORECARD:START -->
**Last evaluated:** 2026-11-28T17:15:14.460Z | **Mode:** `deterministic` | **Trigger F1:** 100.0% | **Tasks:** 43/43 | **Collisions:** 0 | **Drift Flags:** 0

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
| `dxc-sitecore-xp` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 35.0% -> 85.0% (+50.0%) | healthy |
| `dxc-strategy-presales` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 49.3% -> 92.7% (+43.3%) | healthy |
| `dxc-umbraco` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 50.7% -> 92.0% (+41.3%) | healthy |
| `dxc-umbraco-legacy` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 47.7% -> 92.3% (+44.7%) | healthy |
| `dxc-ux-design-systems` | 3 | 100.0% | 100.0% | 100.0% | 3/3 | 46.7% -> 94.3% (+47.7%) | healthy |
<!-- SCORECARD:END -->

## Multi-Target Distribution

Every plugin authored in `plugins/**/plugin.canonical.json` compiles deterministically into `dist/`:
1. `dist/skills-sh/` — [skills.sh](https://skills.sh) portable AAIF skill bundles
2. `dist/antigravity/` — Google Antigravity plugins (`plugin.json`, `hooks.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/`, `agents/`)
3. `dist/claude-code/` — Claude Code marketplace & `${CLAUDE_PLUGIN_ROOT}` plugins
4. `dist/cursor/` — Cursor marketplace, `.mdc` rules, skills & MCP config
5. `dist/codex/` — OpenAI Codex `.agents/plugins/` marketplace & `extensions.com.openai` manifests
6. `dist/gemini-cli/` — Gemini CLI `gemini-extension.json` & `.agents/skills/` bundles
