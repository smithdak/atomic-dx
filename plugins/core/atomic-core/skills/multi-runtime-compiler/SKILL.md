---
name: multi-runtime-compiler
description: "Validate plugin.canonical.json manifests and compile single-source plugins into skills.sh, Antigravity, Claude Code, Cursor, Codex, and Gemini CLI targets plus registry.json and packs.json."
---

# Multi-Runtime Plugin Compiler Guide

Use this skill when validating `plugin.canonical.json` manifests, troubleshooting Role+Generation pack membership, or compiling `atomic-dx` plugins across all six supported agent runtimes.

## 1. Canonical Manifest Contract (`plugin.canonical.json`)

Every plugin lives under `plugins/<category>/<plugin-name>/plugin.canonical.json` and adheres strictly to `schemas/plugin.canonical.schema.json` (`additionalProperties: false`):

- **Identity**: `name` (kebab-case), `displayName`, `version` (semver), `description` (10–1024 chars), `supportedVersions` (non-empty array).
- **Generation Separation**: `platform` (`sitecore | optimizely | umbraco | universal`) and `generation` (`modern | legacy | universal`). Platform-specific `modern` and `legacy` plugins MUST mutually list each other in `conflictsWith`.
- **Pack & Role Routing**: `roles` (`strategy | ux | ba | architect | dev | qa | commerce | frontend | migration | growth`) and optional `packs` array matching `PACK_TEMPLATES` in `packages/compiler/src/packs.ts`.
- **Capabilities & Toxic-Flow Gate**: Declare `untrustedExternalInput`, `externalNetworkEgress`, `broadFilesystemRead`, `secrets`, and `humanApprovalRequired`. If untrusted input, sensitive assets, and network egress are all active, `humanApprovalRequired` MUST be `true`.
- **Portable Hooks & MCP**: Hooks MUST use `node ./hooks/<file>.mjs` so the compiler can emit Antigravity `hooks.json` directly and rewrite `${CLAUDE_PLUGIN_ROOT}/hooks/<file>.mjs` for Claude Code.

## 2. Six Compiled Distribution Targets

Running `pnpm compile` (or `tsx packages/cli/src/cli.ts compile`) emits LF-normalized artifacts into `dist/`:

| Target | Root Output | Key Manifest / Transform |
| --- | --- | --- |
| `skills-sh` | `dist/skills-sh/skills/<skill>/` | Portable `SKILL.md`, `scripts/`, `references/`, `assets/` |
| `antigravity` | `dist/antigravity/plugins/<name>/` | Strictly whitelisted `plugin.json`, `hooks.json`, prefixed `mcp_config.json`, `rules/AGENTS.md` |
| `claude-code` | `dist/claude-code/` | `.claude-plugin/marketplace.json` + `${CLAUDE_PLUGIN_ROOT}` hooks & `.mcp.json` |
| `cursor` | `dist/cursor/` | `.cursor-plugin/marketplace.json` + `.cursor/rules/<name>.mdc` |
| `codex` | `dist/codex/` | `.agents/plugins/marketplace.json` + `extensions["com.openai"]` metadata |
| `gemini-cli` | `dist/gemini-cli/plugins/<name>/` | `gemini-extension.json`, `GEMINI.md`, `.agents/skills/` |

Root `registry.json` and `packs.json` (16 Role+Generation packs) are regenerated atomically alongside `dist/`.

## 3. Pre-Compile Validation Check

Validate a canonical manifest locally before running a full compile:

```sh
node ./plugins/core/atomic-core/skills/multi-runtime-compiler/scripts/verify-manifest-targets.mjs --manifest ./plugins/core/atomic-core/plugin.canonical.json
```

Never hand-edit `dist/`; always update the canonical plugin source and recompile.
