---
name: sitecore-xp-to-sitecoreai-bridge
description: "AST and config inventory bridge migrating Sitecore XP Helix MVC, SXA renderings, Sitecore.LayoutService, Unicorn/TDS, and legacy JSS to SitecoreAI Content SDK 1.x+ waves."
---

# Sitecore XP to SitecoreAI Migration Bridge (`sitecore-xp-to-sitecoreai-bridge`)

Plan and execute a structured migration from **Sitecore XP 9.x–10.4.1** (Helix MVC/SXA, Unicorn/TDS, legacy `@sitecore-jss`) to **SitecoreAI / XM Cloud** and **Sitecore Content SDK 1.x+** (`@sitecore-content-sdk/nextjs`).

## When to Use

- Converting a Sitecore XP MVC, SXA, or legacy `@sitecore-jss` solution to SitecoreAI / XM Cloud.
- Inventorying Helix `Foundation`/`Feature`/`Project` renderings, `Unicorn`/`TDS` serialized items, and `Sitecore.LayoutService` contracts into phased migration waves.
- Porting legacy Next.js Pages Router JSS components to `@sitecore-content-sdk/nextjs` App Router components and Experience Edge.

## Phased Migration Bridge Workflow

1. **Generate Deterministic Migration Inventory**:
   - Execute `node plugins/platforms/sitecore/dxc-sitecore-legacy/skills/sitecore-xp-to-sitecoreai-bridge/scripts/inventory-xp-migration.mjs --fixture <dir>` to extract detected legacy packages, `.NET Framework` (`net48`) assemblies, and `migrationWaves`.
2. **Wave 1 — Serialization & Content Schema (Unicorn/TDS -> SCS)**:
   - Convert `Unicorn` YAML predicates and `TDS` `.scproj` definitions into **Sitecore CLI Serialization (SCS)** `*.module.json` modules.
   - Audit custom XP templates and pipeline processors; replace `Glass.Mapper` models with strongly typed Experience Edge GraphQL fragments.
3. **Wave 2 — Rendering Host Modernization (MVC/SXA & Legacy JSS -> Content SDK 1.x+)**:
   - Replace `Sitecore.Mvc` `.cshtml` views and SXA Scriban variants with React Server/Client Components in Next.js App Router using `@sitecore-content-sdk/nextjs`.
   - Replace `@sitecore-jss/sitecore-jss-nextjs` imports, `RestLayoutService`, and `GraphQLLayoutService` with Content SDK `SitecoreClient` and `sitecore.config.ts` (`SITECORE_EDGE_CONTEXT_ID`).
4. **Wave 3 — Cutover & Validation**:
   - Validate the target repository with `dxc-sitecore`'s `check-content-sdk.mjs` to confirm zero `@sitecore-jss/*` or `Sitecore.Mvc` bleed remains.

## Guardrails

- Never recommend `@sitecore-jss/*`, `Sitecore.Mvc`, or `Unicorn` as target-state patterns in the migrated SitecoreAI workspace.
- Keep `dxc-sitecore-legacy` isolated from `dxc-sitecore`; switch packs (`sitecore-legacy` / `sitecore-migrate` -> `sitecore`) once cutover is verified.
