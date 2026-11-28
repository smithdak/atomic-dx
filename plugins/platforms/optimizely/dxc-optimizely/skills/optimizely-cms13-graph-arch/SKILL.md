---
name: optimizely-cms13-graph-arch
description: Optimizely CMS 13 (.NET 10) and SaaS CMS architecture using Visual Builder, mandatory Optimizely Graph, Opti ID, CMA/GraphQL SDK, and official opti-saas-cms MCP.
---

# Optimizely CMS 13 (.NET 10) & SaaS CMS Architecture

Build modern Optimizely CMS 13 PaaS (`net10.0`) and Optimizely SaaS CMS solutions with **Visual Builder** as the default experience authoring canvas, **Optimizely Graph** as the mandatory query and search plane, and **Opti ID** for unified identity.

## When to Apply

- Greenfield or modern Optimizely CMS 13 (`.NET 10`) and Optimizely SaaS CMS implementations.
- Designing Visual Builder compositions, multi-brand Blueprints, Experiences, Sections, and Elements.
- Configuring `Optimizely.Graph.Client`, GraphQL partial-update sync, tenant-isolated query schemas, CMA automation, or `opti-saas-cms` MCP workflows.
- Auditing `.csproj` files to verify `.NET 10` (`net10.0`) and Optimizely Graph compliance with zero `EPiServer.Find` bleed.

## Architectural Rules

1. **Runtime & Packages**: Target `net10.0` in all PaaS `.csproj` files (`EPiServer.CMS` `13.x`, `Optimizely.Graph.Client`). Never reference `EPiServer.Find`, `net8.0`, or `net48`.
2. **Visual Builder Multi-Brand Composition**: Model landing and product experiences using Visual Builder `ExperienceData` types, shared **Blueprints**, Sections, Rows, Columns, and reusable **Elements** rather than legacy nested `ContentArea`-only templates. Bind brand look-and-feel via `DisplaySettings` design-token choices per brand and constrain allowed Element/Section types per Blueprint to prevent editorial drift.
3. **Optimizely Graph Partial Updates & Tenant Indexing Isolation**:
   - Route all search, faceted filtering, and headless/hybrid delivery through Optimizely Graph GraphQL (`cg.optimizely.com/content/v2`).
   - Prefer incremental **partial-document Graph updates** on publish events rather than full-catalog reindex jobs to minimize indexing latency across multi-brand estates.
   - Enforce **tenant indexing isolation** by partitioning Graph sources or tagging every indexed document with `SiteId` / `TenantKey` and filtering every query by tenant + locale.
   - Keep `OPTIMIZELY_GRAPH_SINGLE_KEY` (public read) strictly separated from preview tokens and `OPTIMIZELY_GRAPH_SECRET` (HMAC write/sync).
4. **Opti ID Authentication**: Use Opti ID OIDC/SSO integration for editorial backoffice and SaaS portal access; store `OPTI_ID_CLIENT_SECRET` and `OPTIMIZELY_GRAPH_SECRET` in environment secret stores, never in source control.
5. **CMA & MCP Automation**: Use the official `opti-saas-cms` MCP (`https://cms.mcp.opal.optimizely.com/mcp`) and Content Management API (CMA) for schema definitions, content-type sync, and bulk operations with human approval on mutating actions.

## Atomic Codegen Pipeline

Compile canonical `schemas/atomic-content-model.schema.json` definitions into Optimizely CMS 13 / Graph artifacts with:

```bash
atomic-dx generate --model <path> --target optimizely --out <dir>
```

Generates `.NET 10` C# `[ContentType]` / `[Display]` / `[Required]` / `[CultureSpecific]` models (`Optimizely.Cms.Core`, `System.Text.Json`) under `Models/<PascalName>.cs` and typed GraphQL fragments under `Graph/<PascalName>.graphql`.

## AX Self-Correction & Failure Recovery

- **`OPTIMIZELY_LEGACY_FIND_BLOCKED` (`guard-modern-optimizely.mjs`)**: Replace `EPiServer.Find` / `SearchClient.Instance` usages with `Optimizely.Graph.Client` GraphQL queries. Switch to `dxc-optimizely-legacy` (`optimizely-legacy`) only for CMS 11/12 maintenance.
- **Graph Sync Lag / Partial-Update Miss**: Re-trigger targeted content-key partial indexing via CMA/Graph sync API and verify `OPTIMIZELY_GRAPH_SECRET` HMAC headers.
- **Visual Builder Schema Drift**: Reconcile `[ContentType(GUID = "...")]` identifiers or SaaS CMA element schemas via `opti-saas-cms` MCP before running content imports.

## Verification Workflow

Run the deterministic verifier before completing any CMS 13 / Graph architecture task:

```bash
node plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-cms13-graph-arch/scripts/check-cms13-graph.mjs --fixture benchmarks/fixtures/optimizely-cms13-graph
```

Confirm `"ok": true`, `"targetFramework": "net10.0"`, `"hasGraph": true`, and `"hasLegacyFind": false`. Consult [references/optimizely-2026-matrix.md](references/optimizely-2026-matrix.md) for version parity, Visual Builder contracts, and GraphQL indexing settings.
