# Contributing to `atomic-dx`

Thank you for contributing to `atomic-dx`. Every plugin, skill, script, and manifest in this repository is governed by strict deterministic quality, security, and cross-runtime compilation standards.

## 1. Canonical Authoring & Compilation

- Author plugins exclusively under `plugins/<category>/<plugin-name>/plugin.canonical.json`.
- **Never hand-edit `dist/`, `registry.json`, or `packs.json`.** They are generated deterministically by `pnpm compile`.
- Modern and legacy plugins for the same DXP (`dxc-sitecore` vs `dxc-sitecore-legacy`, `dxc-optimizely` vs `dxc-optimizely-legacy`, `dxc-umbraco` vs `dxc-umbraco-legacy`) MUST mutually list each other in `conflictsWith`.

## 2. Skills-First 1 + 3 Subagent Discipline

`atomic-dx` enforces a strict **Skills-First (1 Principal FDE + 3 Isolation Boundaries)** architecture:

- **Do NOT add new persona `agents/*.md` files.** Only the 4 isolation-boundary agents (`principal-fde`, `estate-scout`, `secops-auditor`, `independent-reviewer`) are permitted under `plugins/**/agents/` and in `registry.json`.
- **Add capabilities via modular primitives instead:** author domain workflows as progressive `skills/<name>/SKILL.md` modules, deterministic zero-dependency Node `.mjs` scripts, `PreToolUse` guard hooks, or `@atomic-dx/mcp-server` tools.
- Every skill/agent change must continue to pass Checks 9, 11, 12, and 13 in `pnpm verify`.

## 3. SkillsBench Modularity & Token Budgets

Every plugin is audited by `pnpm audit:skills` (`@atomic-dx/security-scanner`):

- **Skills per plugin:** 1 to 3 focused skills maximum (`SkillsBench` modularity limit).
- **Frontmatter `name`:** lowercase kebab-case (`^[a-z0-9-]+$`), `<= 64` characters, matching the skill directory name.
- **Frontmatter `description`:** `<= 120` estimated tokens (`Math.ceil(chars / 4)`); hard error above 150 tokens.
- **`SKILL.md` body:** `<= 2000` estimated tokens (target `<= 1400` tokens). Move detailed API tables, schemas, and checklists into `references/`.
- **`rules/AGENTS.md`:** `<= 800` estimated tokens.

## 4. Trigger F1 & Eval Harness Gates

Every skill must include `evals/triggers.json` and `evals/tasks.json` validated against `schemas/evals.schema.json`:

- **Trigger F1 (`evals/triggers.json`):** Include both `shouldTrigger` and `shouldNotTrigger` prompt arrays (minimum 2 entries each). `pnpm eval:all` checks BM25 cross-catalog trigger F1 and verifies **0 cross-catalog or cross-generation collisions**.
- **Task Verification (`evals/tasks.json`):** Each task entry requires `id`, `title`, `prompt`, `baselinePassAt1`, `targetPassAt1`, and `verifier.command` (plus optional `expectedExitCode`, `expectedJsonFields`, and `timeoutMs`). Top-level `drift` tracks `baselinePassAt1`, `currentPassAt1`, `deltaPassAt1`, `lastEvaluated`, and `modelMatrix`. SkillShift drift detection flags any skill with `drift.deltaPassAt1 < 2` as `candidate-for-deprecation`.
- **Scorecard Sync:** Running `pnpm eval:all` (without `--plugin`) updates `benchmarks/scorecard.json`, `README.md` (`<!-- SCORECARD:START -->` .. `<!-- SCORECARD:END -->`), and `benchmarks/scorecard.html` (`/* SCORECARD_DATA:START */` .. `/* SCORECARD_DATA:END */`).

## 5. Security & Portability Checklist

- **Cross-platform hooks:** All hook commands in `plugin.canonical.json` MUST invoke Node ESM directly: `node ./hooks/<script>.mjs` (never `bash`, `sh`, `pwsh`, or `*.sh`).
- **PreToolUse contract:** Hooks read tool-call JSON from `stdin` and write `{ "decision": "allow" | "deny", "reason"?: "..." }` (plus structured `code` and `remediation` when `--explain` is passed) to `stdout`.
- **Toxic-Flow guardrail:** Any plugin combining `untrustedExternalInput: true` + (`secrets.length > 0` or `broadFilesystemRead: true`) + `externalNetworkEgress: true` MUST set `"humanApprovalRequired": true`.
- **Zero-secret & hygiene rules:** No stealth/bidi Unicode characters, prompt-injection strings, AWS/GitHub/Stripe tokens, PEM private keys, Luhn-valid payment card numbers (PANs), or hardcoded OS user paths (`/Users/...`, `C:\Users\...`, `C:/Users/...`).
- **Zero-dependency Node ESM scripts:** Skill and hook `.mjs` scripts must support `--file <path>` (or `--fixture <dir>`) validation with non-zero exit codes on invalid inputs, plus backwards-compatible sample execution when invoked without `--file`.

## 6. Documentation & Link Hygiene

- **Progressive disclosure:** Keep [README.md](./README.md) concise as the executive landing page and place deep technical guides, catalogs, and security details under `docs/` (see [AGENTS.md](./AGENTS.md) for the documentation map).
- **Zero stale persona references:** Never reference deprecated persona agent names anywhere in documentation, traces, or playbooks; refer only to the 4 isolation-boundary agents (`principal-fde`, `estate-scout`, `secops-auditor`, `independent-reviewer`).
- **Link & marker integrity:** Verify all relative Markdown links, LF (`\n`) line endings, and `README.md` scorecard markers via `pnpm verify`.

## 7. Line Endings & Verification Gate

- **LF (`\n`) ONLY:** `.gitattributes` enforces LF everywhere. Never commit CRLF (`\r\n`) in `.mjs`, `.ts`, `.json`, `.md`, `.yml`, or `.html` files.
- Before opening a pull request, run the full verification suite:

```bash
pnpm test
```

This runs `pnpm typecheck && pnpm build && pnpm compile && pnpm audit:skills && pnpm eval:all && pnpm verify`.
