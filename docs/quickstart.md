# Quickstart: 5-Minute Operator Guide & 6-Runtime Install

[README](../README.md) · **Quickstart** · [Architecture](./architecture.md) · [Catalog](./catalog.md) · [Security & Evals](./security-and-evals.md)

Get `atomic-dx` running locally, inspect a client DXP estate, scaffold a client-isolated workspace, generate cross-DXP code from an Atomic Design contract, plan a 1+3 delegation playbook, and wire `@atomic-dx/mcp-server` across all 6 supported AI coding runtimes.

---

## 1. Prerequisites & Workspace Build

- **Node.js:** `>= 20.0.0` (Node 22 LTS recommended)
- **pnpm:** `>= 12` (declared `packageManager`: `pnpm@12.14.0`; `engines.pnpm >= 9.0.0`)

Install dependencies and build all workspace packages (`compiler`, `atomic-codegen`, `security-scanner`, `eval-harness`, `mcp-server`, `cli`):

```bash
pnpm install
pnpm build
pnpm compile
```

Run `pnpm test` at any point to execute the full pipeline (`typecheck` -> `build` -> `compile` -> `audit:skills` -> `eval:all` -> `verify`).

---

## 2. Core CLI Walkthrough

> Tip: `pnpm` scripts expose `generate`, `init-client`, `delegate`, `team`, `compile`, `mcp`, `audit:skills`, `eval:all`, and `verify`. Subcommands without a top-level `pnpm` alias (`detect`, `packs`, `install-cmd`, `doctor`) run directly via `pnpm exec tsx packages/cli/src/cli.ts <subcommand>`.

### Step 1 — Detect DXP Platform, Generation & EOL Exposure (`detect`)

Scan any client repository or solution folder for `.csproj`, `Directory.Packages.props`, target frameworks (`net48`, `net8.0`, `net10.0`), `package.json`, and CMS artifacts:

```bash
pnpm exec tsx packages/cli/src/cli.ts detect ./benchmarks/fixtures/sitecore-xp-10-4
pnpm exec tsx packages/cli/src/cli.ts detect ./benchmarks/fixtures/umbraco-17-bellissima --json
```

`detect` outputs `platform`, `generation` (`modern | legacy | hybrid | unknown`), `targetFrameworks`, `eolFlags`, `recommendedPack`, `secondaryPacks`, and concrete file `evidence`.

### Step 2 — Browse Curated Packs (`packs` & `install-cmd`)

Inspect all **19 Role + Generation packs** (each bundling the `atomic-secops` floor and enforcing mutual `conflictsWith` separation) and generate copy-paste install commands:

```bash
pnpm exec tsx packages/cli/src/cli.ts packs
pnpm exec tsx packages/cli/src/cli.ts install-cmd --pack agency-operator --target all
pnpm exec tsx packages/cli/src/cli.ts install-cmd --pack sitecore --target antigravity
```

### Step 3 — Bootstrap a Client-Isolated Workspace (`init-client`)

Create a client-scoped workspace pinned to a single non-conflicting pack with `strictClientIsolation: true`:

```bash
pnpm init-client -- acme-corp --pack sitecore --dir ./clients/acme-corp --runtime all
```

This writes three LF-normalized files inside `./clients/acme-corp`:
- `.atomic-dx.json` — binds `clientSlug`, `pack`, `plugins`, `allowedWorkspaceRoot: "."`, and `strictClientIsolation: true` (enforced at runtime by `atomic-secops`).
- `.agents/plugins.json` — machine-readable pack metadata and per-runtime install commands.
- `AGENTS.md` — client-specific isolation boundaries, platform guardrails, and runtime setup instructions.

### Step 4 — Compile Cross-DXP Artifacts (`generate`)

Compile one canonical `atomic-content-model.json` into production-ready code across **SitecoreAI Content SDK 1.x**, **Optimizely CMS 13 (`.NET 10`) + Graph**, **Umbraco 17 LTS Bellissima**, and **BA/QA Gherkin** feature files:

```bash
pnpm generate -- \
  --model plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json \
  --out ./generated \
  --target all
```

Target a single platform with `--target sitecore | optimizely | umbraco | gherkin`, or append `--json` for structured file output.

### Step 5 — Inspect the 1+3 Roster & Plan Delegation (`team` & `delegate`)

View the **4 Frontier Agents** (`principal-fde`, `estate-scout`, `secops-auditor`, `independent-reviewer`) backing all 17 plugins and 49 progressive skills:

```bash
pnpm team
pnpm team -- --platform sitecore --json
```

Generate a phase-by-phase execution plan from one of the 5 engagement playbooks (`rfp-to-proposal`, `legacy-eol-modernization`, `multi-brand-b2b-commerce`, `azure-data-ai-search`, `managed-ops-qbr`) or any free-text client objective:

```bash
pnpm delegate -- rfp-to-proposal --client meridian --platform sitecore
pnpm delegate -- "Upgrade Umbraco 13 AngularJS App_Plugins to Umbraco 17 Bellissima" --client northwind --json
```

Each plan lists `recommendedPacks`, `excludedConflictingPlugins`, ordered phases (`ownerAgent`, `isolationBoundary`, progressive `skills`, `parallelWith`, `verifierCommand`, `humanApprovalGate`), and `nextCommands`.

### Step 6 — Run Executive Diagnostics (`doctor`)

Run compilation, SkillsBench/ToxicSkills security auditing, and the 49-skill eval harness in a single Pass/Fail table:

```bash
pnpm exec tsx packages/cli/src/cli.ts doctor
pnpm exec tsx packages/cli/src/cli.ts doctor --json
```

---

## 3. Installing Plugins Across All 6 Runtimes

`pnpm compile` builds 17 canonical plugins into six ready-to-install directories under `dist/`. Choose a curated pack (for example `agency-operator`, `sitecore`, `optimizely-legacy`, or `umbraco`) and run `install-cmd --pack <id> --target <runtime>`, or use the patterns below:

| Runtime | Compiled Output Root | Installation Command / Mechanism |
| :--- | :--- | :--- |
| **Antigravity** | `dist/antigravity/plugins/<plugin>` | Copy plugin folders into `~/.gemini/antigravity/plugins/<plugin>` |
| **Claude Code** | `dist/claude-code/.claude-plugin/marketplace.json` | `claude plugin marketplace add ./dist/claude-code` then `claude plugin install <plugin>@atomic-dx` |
| **Cursor** | `dist/cursor/.cursor-plugin/marketplace.json` | Register marketplace or copy `dist/cursor/plugins/<plugin>` into `.cursor/plugins/<plugin>` |
| **OpenAI Codex** | `dist/codex/.agents/plugins/marketplace.json` | Register `.agents/plugins/marketplace.json` or copy `dist/codex/plugins/<plugin>` into `.agents/plugins/<plugin>` |
| **Gemini CLI** | `dist/gemini-cli/plugins/<plugin>/gemini-extension.json` | `gemini extensions install ./dist/gemini-cli/plugins/<plugin>` |
| **skills.sh (AAIF)** | `dist/skills-sh/skills/<skill>` | `npx skills add ./dist/skills-sh --all` or `--skill <skill-name>` |

> Never install both a modern pack (`sitecore`, `optimizely`, `umbraco`) and its legacy counterpart (`*-legacy`) into the same client workspace—mutual `conflictsWith` rules and `PreToolUse` hooks enforce generation isolation.

---

## 4. Wiring `@atomic-dx/mcp-server`

`packages/mcp-server` implements a zero-dependency stdio JSON-RPC 2.0 MCP server (`protocolVersion: "2025-11-25"`) exposing **6 tools** (`atomic_plan_delegation`, `atomic_detect_estate`, `atomic_generate_dxp`, `atomic_init_client`, `atomic_audit_repo`, `atomic_list_team`) and **4 resources** (`atomic://registry`, `atomic://packs`, `atomic://scorecard`, `atomic://playbooks`).

Start it directly from the repository root:

```bash
pnpm mcp
```

`atomic-core` automatically compiles this MCP configuration into Antigravity (`mcp_config.json`), Claude Code (`.mcp.json` with `${CLAUDE_PLUGIN_ROOT}`), Cursor (`mcp.json`), Codex (`.mcp.json`), and Gemini CLI (`gemini-extension.json`). To register it manually in any MCP-capable client, point the client to:

```json
{
  "mcpServers": {
    "atomic-dx": {
      "command": "node",
      "args": ["./packages/mcp-server/dist/index.js"]
    }
  }
}
```

---

## Next Steps

- Deep dive into the 1+3 architecture, modern/legacy isolation, and 6-target compiler: [docs/architecture.md](./architecture.md)
- Explore every agent, plugin, skill, pack, and playbook: [docs/catalog.md](./catalog.md)
- Review CISO isolation, ToxicSkills scanning, and SkillShift benchmarks: [docs/security-and-evals.md](./security-and-evals.md)
