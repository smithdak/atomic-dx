# Security, Isolation & Eval Benchmarks

[README](../README.md) · [Quickstart](./quickstart.md) · [Architecture](./architecture.md) · [Scorecard](../benchmarks/scorecard.html) · **Security & Evals**

`atomic-dx` treats security, client workspace isolation, token hygiene, trigger precision, and skill uplift as deterministic, CI-enforced invariants rather than prompt-only conventions.

---

## 1. Client-Isolation Confinement (`.atomic-dx.json` & `atomic-secops`)

Agencies routinely operate across competing enterprise clients from a single workstation. `atomic-dx init-client` scaffolds a strict boundary inside each client directory:

```json
{
  "schemaVersion": "1.0.0",
  "clientSlug": "acme-industrial",
  "pack": "sitecore-legacy",
  "plugins": ["atomic-secops", "dxc-sitecore-legacy"],
  "allowedWorkspaceRoot": ".",
  "strictClientIsolation": true
}
```

At runtime, `plugins/core/atomic-secops/hooks/client-isolation-guard.mjs` inspects every tool call's arguments, `cwd`, and `workspacePaths` before execution:

| Code | Severity | What It Blocks |
| :--- | :--- | :--- |
| `SECOPS_WORKSPACE_ESCAPE` | `critical` | Any absolute path outside `allowedWorkspaceRoot` / `workspacePaths`, or any relative `../` traversal escaping `payload.cwd` into a sibling client directory. |
| `SECOPS_SENSITIVE_FILE` | `critical` | Access to `.env*`, `.ssh`, `id_rsa`, `id_ed25519`, or `.aws/credentials` / `.aws/config`. |
| `SECOPS_LIVE_CREDENTIAL` | `critical` | Tool arguments containing AWS access keys (`AKIA...`), Stripe live keys (`sk_live_...`), GitHub PATs (`ghp_...`, `github_pat_...`), or PEM private key headers. |
| `SECOPS_RAW_PAN` | `critical` | Any 13–19 digit payment card candidate passing the **Luhn check**; requires tokenized PSP references instead. |

Additionally, `dxc-optimizely`'s `PreToolUse` hook enforces `OPTIMIZELY_PCI_CARD_STORAGE_BLOCKED` to prevent direct card/CVV persistence in Commerce Connect 15 `DbContext`/SQL flows.

---

## 2. ToxicSkills, DDIPE & Hygiene Scanner (`@atomic-dx/security-scanner`)

Running `pnpm audit:skills` (`packages/security-scanner/src/scanner.ts`) scans every `plugin.canonical.json`, `SKILL.md`, `references/`, `scripts/`, `rules/`, `hooks/`, and MCP config file across all 17 plugins:

- **Stealth Unicode & Bidi Overrides (`SECURITY_STEALTH_UNICODE`):** Rejects invisible zero-width or bidirectional override characters (`\u200B-\u200F`, `\u202A-\u202E`, `\u2066-\u2069`, or non-BOM `\uFEFF`).
- **DDIPE Prompt Injection Detection:** Rejects instruction overrides (`DDIPE_IGNORE_INSTRUCTIONS`), safety bypass directives (`DDIPE_BYPASS_SAFETY`), exfiltration directives (`DDIPE_EXFILTRATE`), remote pipe-to-shell commands (`DDIPE_PIPE_TO_SHELL`), and malicious hidden HTML directives (`DDIPE_HIDDEN_HTML_DIRECTIVE`).
- **Secrets & Raw PAN Scan:** Detects embedded AWS/Stripe/GitHub keys, PEM private keys, and Luhn-valid payment card numbers (`SECRET_RAW_PAN`).
- **Portability & OS Hygiene:** Enforces cross-platform Node hook invocations (`HOOK_NON_PORTABLE_COMMAND` rejects `bash`/`sh`/`pwsh`/`*.sh`), LF line endings (`HYGIENE_CRLF_LINE_ENDINGS`), and zero hardcoded OS user home paths (`HYGIENE_HARDCODED_OS_PATH`).

### Toxic-Flow Policy (`humanApprovalRequired`)

`packages/security-scanner/src/toxic-flow.ts` evaluates the **Toxic-Flow trifecta** on every plugin's `capabilities` block:

1. **Untrusted external input** (`untrustedExternalInput: true` or webhook/remote/user-input sources), **AND**
2. **Sensitive assets** (`secrets.length > 0`, `broadFilesystemRead: true`, or `sensitiveAssets: true`), **AND**
3. **External network egress** (`externalNetworkEgress: true` or non-empty `networkEgress`).

Any plugin combining all three without `"humanApprovalRequired": true` fails the audit with `TOXIC_FLOW_UNAPPROVED`.

---

## 3. SkillsBench Token Budgets & Modularity Limits

`packages/security-scanner/src/token-budget.ts` enforces progressive-disclosure discipline so loaded skills never bloat the agent's context window (`tokens = Math.ceil(text.trim().length / 4)`):

| Artifact | Rule / Target | Hard Error Threshold | Error Code |
| :--- | :--- | :--- | :--- |
| **Plugin `skills/`** | Modular workflow scope | `> 3` skills per plugin | `SKILLSBENCH_MAX_SKILLS_EXCEEDED` |
| **`SKILL.md` `name`** | `^[a-z0-9-]+$`, matches dir | `> 64` chars or mismatch | `AAIF_INVALID_NAME_FORMAT` / `AAIF_NAME_DIR_MISMATCH` |
| **`SKILL.md` `description`** | Recommended `<= 120` tokens | `> 150` tokens (or `> 1024` chars) | `SKILLSBENCH_DESC_TOKENS_ERROR` |
| **`SKILL.md` body** | Recommended `<= 1400` tokens | `> 2000` tokens | `SKILLSBENCH_BODY_TOKENS_ERROR` |
| **`rules/AGENTS.md`** | Concise runtime guardrails | `> 800` tokens | `SKILLSBENCH_AGENTS_TOKENS_ERROR` |

Verbose schemas, field matrices, and checklists are kept inside `skills/<name>/references/` and loaded only when needed.

---

## 4. BM25 Trigger F1, Collision Gate & Deterministic Tasks

`pnpm eval:all` (`@atomic-dx/eval-harness`) evaluates every skill across two orthogonal gates before updating `benchmarks/scorecard.json`, `README.md`, and `benchmarks/scorecard.html`:

### BM25 Cross-Catalog Trigger F1 & Collision Gate (`trigger-eval.ts`)

- Builds a weighted BM25 corpus index (`k1 = 1.5`, `b = 0.75`) over every skill's name (`3x`), description (`2.5x`), plugin name (`2x`), platform/generation/versions/roles (`2x`), and body summary (`0.75x`).
- Applies platform and generation awareness multipliers (`1.35x` boost on matching platform/generation/migration signals; `0.45x` / `0.40x` penalty on cross-platform or cross-generation mismatches).
- Evaluates every prompt in `evals/triggers.json` (`shouldTrigger` and `shouldNotTrigger`) against **all 49 skills simultaneously** and classifies any failure as `cross-skill`, `cross-generation`, or `false-positive`.
- **Current verified baseline:** **100.0% Recall · 100.0% Precision · 100.0% Trigger F1 · 0 Collisions** across all 49 skills.

### Deterministic Task Verifiers (`task-eval.ts`)

- Executes all 49 `evals/tasks.json` deterministic Node `.mjs` verifier commands (`expectedExitCode`, `expectedJsonFields`) and optionally runs `--live` rubric checks when `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY` is configured.
- **Current verified baseline:** **49/49 deterministic tasks passing**.

### SkillShift Auto-Deprecation (`drift.ts`)

- Tracks `baselinePassAt1`, `currentPassAt1`, and `deltaPassAt1 = currentPassAt1 - baselinePassAt1` across frontier model matrices.
- Any skill whose uplift drops below **+2.0 percentage points** (`deltaPassAt1 < 2`) is automatically flagged as **`candidate-for-deprecation`** so stagnant skills are refactored or retired instead of lingering in context.
- **Current verified baseline:** **0 drift flags** across all 17 plugins (uplift ranging from **+41.3pp to +53.7pp**).

---

## 5. The 14-Check Repository Verification Suite (`pnpm verify`)

`scripts/verify-repo.mjs` runs 14 deterministic end-to-end checks after build, compile, audit, and evals:

| Check | What It Verifies |
| :--- | :--- |
| **1. Stale Pack Hygiene** | Zero legacy `dxc-sitecore-xp` or standalone legacy pack references across plugins, packages, traces, manifests, and scorecard artifacts. |
| **2. Fixture Estate Detection** | `detectProject()` classifies all 6 fixtures (`sitecore-xp-10-4`, `sitecore-ai-content-sdk`, `optimizely-cms12-find`, `optimizely-cms13-graph`, `umbraco-13-eol`, `umbraco-17-bellissima`) accurately. |
| **3. `PreToolUse` Hook Allow/Deny** | All 4 `PreToolUse` hooks (`atomic-secops`, `dxc-sitecore`, `dxc-optimizely`, `dxc-umbraco`) return `deny` on forbidden patterns and `allow` on compliant calls. |
| **4. Antigravity Spec Compliance** | All 17 `dist/antigravity/plugins/*/plugin.json` manifests contain only allowlisted keys, and all 4 `hooks.json` files use `<plugin>-hooks`, `PreToolUse` matcher arrays, and integer `timeout` seconds. |
| **5. 6-Target Compilation Parity** | Validates `registry.json` (17 plugins), `packs.json` (19 packs), marketplace manifests, per-plugin manifests across all 6 `dist/` targets, and `>= 49` `dist/skills-sh/skills/*/SKILL.md` bundles. |
| **6. Negative-Input Script Failures** | Confirms 5 core validation scripts (`check-raid-register.mjs`, `check-wcag-matrix.mjs`, `check-cutover-gate.mjs`, `validate-agentic-feed.mjs`, `check-redirect-parity.mjs`) exit non-zero on invalid payloads. |
| **7. Cross-DXP Codegen E2E** | Runs `atomic-dx generate --target all` on `sample-atomic-model.json` and verifies LF endings, modern SDK imports, uSync/Lit outputs, Gherkin features, and zero legacy APIs. |
| **8. Client Workspace Scaffolding** | Runs `atomic-dx init-client` and verifies `.atomic-dx.json` (`strictClientIsolation: true`), `.agents/plugins.json`, and `AGENTS.md`. |
| **9. 1+3 Agent Compilation** | Verifies all 4 frontier agents (`principal-fde`, `estate-scout`, `secops-auditor`, `independent-reviewer`) exist in source, Antigravity `dist/`, Claude Code `dist/`, and `registry.json`. |
| **10. `--explain` Hooks & Brand Hygiene** | Invokes all 4 `PreToolUse` hooks with `--explain` to assert structured `{ decision, code, remediation }` JSON and verifies zero stale standalone `Opal AI` mentions without `Mark AI`. |
| **11. Exact 4-Agent Cap** | Enforces that no extra persona `.md` files exist under `plugins/**/agents/` or `registry.json` beyond the 4 canonical 1+3 agents. |
| **12. MCP Server Stdio JSON-RPC 2.0** | Spawns `packages/mcp-server/dist/index.js` over stdio and verifies `initialize` (`2025-11-25`), 6 tools, 4 `atomic://` resources, `atomic_list_team`, and `atomic_plan_delegation`. |
| **13. Playbooks & `delegate` / `team` CLI** | Validates all 5 `playbooks/*.json` schemas and tests `atomic-dx delegate` and `atomic-dx team --json` end-to-end. |
| **14. Docs Cohesion & Link Integrity** | Verifies all 10 documentation files exist with LF (`\n`) endings, zero broken relative Markdown links, zero deprecated persona agent identifiers, and preserved `SCORECARD` markers in `README.md`. |
