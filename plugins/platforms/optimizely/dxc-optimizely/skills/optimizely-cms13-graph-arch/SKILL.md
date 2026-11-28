---
name: optimizely-cms13-graph-arch
description: Optimizely CMS 13 (.NET 10) and SaaS CMS architecture using Visual Builder, mandatory Optimizely Graph, Opti ID, CMA/GraphQL SDK, and official opti-saas-cms MCP.
---

# Optimizely CMS 13 (.NET 10) & SaaS CMS Architecture

Build modern Optimizely CMS 13 PaaS (`net10.0`) and Optimizely SaaS CMS solutions with **Visual Builder** as the default experience authoring canvas, **Optimizely Graph** as the mandatory query and search plane, and **Opti ID** for unified identity.

## When to Apply
- Greenfield or modern Optimizely CMS 13 (`.NET 10`) and Optimizely SaaS CMS implementations.
- Designing Visual Builder compositions, blueprints, experiences, sections, and elements.
- Configuring `Optimizely.Graph.Client`, GraphQL query schemas, Content Management API (CMA) automation, or `opti-saas-cms` MCP workflows.
- Auditing `.csproj` files to verify `.NET 10` (`net10.0`) and Optimizely Graph compliance with zero `EPiServer.Find` bleed.

## Architectural Rules
1. **Runtime & Packages**: Target `net10.0` in all PaaS `.csproj` files (`EPiServer.CMS` `13.x`, `Optimizely.Graph.Client`). Never reference `EPiServer.Find` or `net8.0`/`net48`.
2. **Visual Builder First**: Model pages and landing experiences using Visual Builder Experience types, Blueprints, Sections, Rows, Columns, and reusable Elements rather than legacy nested `ContentArea`-only templates.
3. **Mandatory Optimizely Graph**: Route all search, faceted filtering, and headless/hybrid content delivery through Optimizely Graph GraphQL endpoints (`cg.optimizely.com/content/v2`). Use typed GraphQL fragments per Visual Builder element and persist preview tokens separately from single-key delivery queries.
4. **Opti ID Authentication**: Use Opti ID OIDC/SSO integration for editorial backoffice and SaaS portal access; store `OPTI_ID_CLIENT_SECRET` and `OPTIMIZELY_GRAPH_SECRET` in environment secret stores, never in source control.
5. **CMA & MCP Automation**: Use the official `opti-saas-cms` MCP (`https://cms.mcp.opal.optimizely.com/mcp`) and Content Management API (CMA) for schema definitions, content-type sync, and bulk operations with human approval on mutating actions.

## Verification Workflow
Run the deterministic verifier before completing any CMS 13 / Graph architecture task:

```bash
node plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-cms13-graph-arch/scripts/check-cms13-graph.mjs --fixture benchmarks/fixtures/optimizely-cms13-graph
```

Confirm `"ok": true`, `"targetFramework": "net10.0"`, `"hasGraph": true`, and `"hasLegacyFind": false`. Consult `references/optimizely-2026-matrix.md` for full version parity, Visual Builder element contracts, and GraphQL indexing settings.
