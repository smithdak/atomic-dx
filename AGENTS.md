# AGENTS.md — `atomic-dx` Universal Contributor & Agent Contract

This repository (`atomic-dx`) builds an enterprise Agentic DX & DXP plugin suite covering Strategy -> UX -> BA -> Development -> QA -> Managed Ops across **Sitecore** (Modern Content SDK + Legacy XP/MVC), **Optimizely** (Modern CMS 13/Graph + Legacy CMS 11/12/Find/Commerce 14), **Umbraco** (Modern 17 Bellissima + Legacy 8/10/13 LTS), **Azure / Databricks / Coveo AI**, **Agentic Commerce (UCP/ACP/MCP)**, **24x7 Managed Ops**, and **Cross-DXP Atomic Codegen**.

## Progressive Documentation Map

Do not scan the entire repository for context—read only the target document needed for your task:

- [README.md](./README.md) — Landing overview, 1 + 3 architectural thesis, quick install, and live eval scorecard.
- [docs/quickstart.md](./docs/quickstart.md) — CLI (`detect`, `init-client`, `generate`, `delegate`, `team`), MCP stdio server, and IDE setup.
- [docs/architecture.md](./docs/architecture.md) — Canonical compiler, 6 target runtimes, 1 + 3 isolation boundaries, and PreToolUse guardrails.
- [docs/catalog.md](./docs/catalog.md) — Full catalog of 17 plugins, 49 progressive skills, and 19 installation packs.
- [docs/security-and-evals.md](./docs/security-and-evals.md) — ToxicSkills/DDIPE scanner, client isolation, BM25 trigger F1, and SkillShift drift gates.
- [traces/fortune500-replatform-trace.md](./traces/fortune500-replatform-trace.md) — End-to-end multi-stage Fortune 500 Sitecore XP -> SitecoreAI execution trace.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Authoring workflow, eval schemas, link hygiene, and verification commands.

## Core Engineering & SkillsBench Rules

1. **SkillsBench 2-3 Skill Modularity**
   - Every plugin under `plugins/` MUST contain at most **3 skills** (`skills/` subdirectories).
   - Keep each skill focused on a single cohesive workflow rather than bundling monolithic handbooks.

2. **Token & Context Discipline**
   - `SKILL.md` frontmatter `name`: lowercase `[a-z0-9-]+`, `<= 64` characters, strictly matching its parent directory name.
   - `SKILL.md` frontmatter `description`: non-empty, `<= 1024` characters, and **`<= 120` estimated tokens** (`Math.ceil(text.length / 4)`). Never exceed 150 tokens.
   - `SKILL.md` body: **`<= 2000` estimated tokens** (target `<= 1400` tokens). Move verbose schemas, API tables, and checklists into `references/`.
   - `rules/AGENTS.md`: **`<= 800` estimated tokens**.

3. **Deterministic Scripts & Cross-Platform Hooks**
   - Scripts under `skills/<name>/scripts/` and `hooks/` MUST be deterministic Node ESM `.mjs` scripts (`#!/usr/bin/env node` optional, always executable via `node`).
   - All hook commands in `plugin.canonical.json` MUST use cross-platform Node invocations: `node ./hooks/<file>.mjs` (or `${CLAUDE_PLUGIN_ROOT}/hooks/<file>.mjs` after compilation). Never use `bash`, `sh`, PowerShell-only syntax, or `./script.sh`.
   - Use **LF (`\n`)** line endings everywhere (`*.mjs`, `*.ts`, `*.json`, `*.md`, `*.yml`). Never commit CRLF (`\r\n`).
   - Never hardcode OS-specific user paths (`/Users/...`, `C:\Users\...`, `C:/Users/...`).

4. **Zero Stale Legacy Bleed (Modern vs Legacy Separation)**
   - Every plugin MUST declare `"platform"` (`sitecore | optimizely | umbraco | universal`) and `"generation"` (`modern | legacy | universal`).
   - Legacy plugins (e.g., Sitecore XP/MVC `net48`, Optimizely CMS 12 / Find, Umbraco 13 AngularJS) and modern plugins (e.g., SitecoreAI Content SDK, Optimizely CMS 13 / Graph, Umbraco 17 Lit/Bellissima) MUST mutually declare each other in `"conflictsWith"`.
   - Migration plugins (`*-migrate`) bridge legacy -> modern explicitly and must never recommend deprecated APIs as target-state patterns.

5. **Security & Toxic-Flow Guardrails**
   - Never include stealth Unicode/bidi override characters, prompt-injection strings, secrets, PANs, or private keys.
   - Any plugin combining untrusted external input + sensitive assets (`secrets` or broad filesystem read) + external network egress MUST declare `"humanApprovalRequired": true` in `capabilities`.

6. **Canonical Single Source of Truth**
   - Author plugins once in `plugins/<category>/<name>/plugin.canonical.json`.
   - Never hand-edit `dist/`. Run `pnpm compile` to regenerate all 6 IDE/CLI distribution targets (`skills-sh`, `antigravity`, `claude-code`, `cursor`, `codex`, `gemini-cli`).

7. **Skills-First Subagent Discipline (1 Principal FDE + 3 Isolation Boundaries)**
   - **Default to Skills, Scripts, Hooks, and MCP tools — never add persona subagents; subagents are reserved strictly for context quarantine, adversarial security, and independent review.**
   - Only 4 agents are permitted in `plugins/**/agents/` and `plugin.canonical.json`:
     1. `principal-fde` (`atomic-core`, `main-loop`) — primary continuous engagement loop loading progressive skills on demand.
     2. `estate-scout` (`dxc-migration-data`, `context-quarantine`) — read-only discovery isolation for legacy codebases, 100k+ URL crawls, and dense RFPs.
     3. `secops-auditor` (`atomic-secops`, `adversarial-security`) — read-only adversarial client-isolation, PCI/PII egress, and ToxicSkills/DDIPE audit.
     4. `independent-reviewer` (`dxc-qa-launch-growth`, `independent-review`) — read-only fresh-eyes principal architecture, PR, WCAG/AEO/CWV, and go-live critic.
   - New domain workflows MUST be authored as modular `skills/<name>/SKILL.md` + deterministic `.mjs` scripts, `PreToolUse` hooks, or `@atomic-dx/mcp-server` tools—never as Conway's Law role-playing `agents/*.md` files.
