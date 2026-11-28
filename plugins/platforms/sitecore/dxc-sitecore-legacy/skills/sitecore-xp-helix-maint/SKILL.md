---
name: sitecore-xp-helix-maint
description: "Maintain Sitecore XP and XM 9.x-10.4.1 Helix architecture, MVC, SXA, Solr 9.8.1, .NET 8 Identity Server, Unicorn, TDS, SCS, SPE, and legacy JSS."
---

# Sitecore XP Helix Maintenance (`sitecore-xp-helix-maint`)

Maintain and stabilize **Sitecore XP / XM 9.x through 10.4.1** solutions adhering to **Helix** modular architecture, **MVC / SXA**, **Solr 9.8.1**, **.NET 8 Identity Server**, and **Unicorn / TDS / SCS** serialization.

## When to Use

- Maintaining `Foundation`, `Feature`, and `Project` modules in a `.NET Framework 4.8` (`net48`) Sitecore XP solution.
- Patching or operating **Solr 9.8.1** search indexes, **Sitecore Identity Server (.NET 8 on XP 10.4.1)**, **Sitecore PowerShell Extensions (SPE)**, **Unicorn**, **TDS**, or **Sitecore Content Serialization (SCS)**.
- Maintaining existing **Sitecore JSS Legacy** (`@sitecore-jss/*`) rendering hosts on XP 10.x prior to Content SDK modernization.

## Helix & Platform Maintenance Workflow

1. **Validate Helix Layer Boundaries**:
   - Run `node plugins/platforms/sitecore/dxc-sitecore-legacy/skills/sitecore-xp-helix-maint/scripts/check-helix-layers.mjs --fixture <dir> --self-test` to verify unidirectional `Project -> Feature -> Foundation` dependency rules.
   - Keep shared abstractions (`Sitecore.Kernel`, indexing, logging, DI containers) in `Foundation` and isolated business capabilities in `Feature`.
2. **Verify Runtime & Search Compatibility**:
   - Confirm XP 10.4.1 runtime targets `.NET Framework 4.8` for CM/CD roles while **Sitecore Identity Server 10.4.1 runs on .NET 8** (not EOL .NET Core 3.1 / .NET 6).
   - Validate **Solr 9.8.1** schema compatibility, managed schema population, and TLS configuration for `Sitecore.ContentSearch.SolrProvider`.
   - Reference [references/xp-eol-lifecycle.md](references/xp-eol-lifecycle.md) for exact 9.x–10.4.1 support windows and extended support terms.
3. **Serialization & SPE Hardening**:
   - Keep `Unicorn` (`*.yml` predicates), `TDS` (`.scproj`), or `SCS` (`*.module.json`) predicates non-overlapping across Helix modules.
   - Restrict **SPE (Sitecore PowerShell Extensions)** remoting endpoints to authenticated CI pipelines and disable anonymous/default credentials in CD roles.

## Guardrails

- Never introduce `dxc-sitecore` modern Content SDK packages into a `net48` XP MVC host; keep legacy maintenance isolated from greenfield SitecoreAI builds.
- Never allow cross-Feature or Foundation-to-Feature references in Helix `.csproj` files.
