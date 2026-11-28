---
name: umbraco-17-lts-compose
description: Umbraco 17 LTS (.NET 10, supported through late 2028) & 18 STS architecture, Content Delivery API, backoffice load balancing, UTC date handling, uSync/Deploy CI, Umbraco Compose GraphQL/Ingestion APIs, and @umbraco-cms/mcp-hosted.
---

# Umbraco 17 LTS (.NET 10) & Umbraco Compose Architecture

Use this skill when designing, configuring, or validating **Umbraco 17 LTS** (`.NET 10`, Long-Term Support through November 2028) or **Umbraco 18 STS** solutions, headless **Content Delivery API** endpoints, multi-brand hostname/culture governance, multi-server **load balancing**, **UTC date/time** enforcement, **uSync / Umbraco Deploy** CI pipelines, and **Umbraco Compose** orchestration.

## Core Architecture Standards

1. **Target Framework & Support Lifecycle**
   - Pin projects to `<TargetFramework>net10.0</TargetFramework>` for Umbraco 17 LTS (2025–2028 LTS window) and Umbraco 18 STS.
   - Consult [references/umbraco-2026-matrix.md](references/umbraco-2026-matrix.md) for exact release dates, EOL cutoffs, and package compatibility.
2. **Content Delivery API & Multi-Brand Hostname / Culture Governance**
   - Enable `Umbraco:CMS:DeliveryApi` with scoped API keys (`UMBRACO_DELIVERY_API_KEY`) for preview and protected member/B2B segments.
   - Map brand hostnames and ISO cultures explicitly via `IDomainService` on each root site node; enforce `Start-Item` header scoping on Delivery API requests so multi-brand queries never bleed across tenants.
   - Invalidate output caches via `Umbraco.Cms.Core.Notifications` (`ContentPublishedNotification`) scoped by brand root ID rather than global cache flushes or polling.
3. **Backoffice Load Balancing & UTC Date/Time**
   - Enforce explicit server roles via `IServerRoleAccessor`: designate a single `SchedulingPublisher` instance (`SqlMainDomLock`) for backoffice editing and content sync, and stateless `Subscriber` replicas for public traffic.
   - Store and serialize all publish, schedule, and commerce timestamps in **UTC** (`Umbraco:CMS:Runtime:UtcDates = true`, `DateTimeOffset.UtcNow`); convert to editor or storefront time zones only at the presentation boundary.
   - Back distributed media with Azure Blob Storage or S3 and route sticky backoffice sessions solely to the `SchedulingPublisher` node.
4. **uSync & Umbraco Deploy CI/CD**
   - Version-control schema artifacts (`DocumentTypes`, `DataTypes`, `MediaTypes`, `Templates`) using **uSync** (`uSync/v17`) or **Umbraco Deploy** `.uda` files with `ExportOnSave` disabled in production.
5. **Umbraco Compose (GraphQL & Ingestion APIs)**
   - Model cross-source orchestration in **Umbraco Compose** by pushing external PIM/ERP/DAM entities through the **Ingestion API** and querying unified collections via **Compose GraphQL**.
   - Gate `@umbraco-cms/mcp-hosted` mutating workflows behind non-production or human-approval checks.

## Atomic Codegen Pipeline

Compile canonical `schemas/atomic-content-model.schema.json` models into Umbraco 17 LTS artifacts:

```bash
atomic-dx generate --model <path> --target umbraco --out <dir>
```

Emits deterministic `uSync/v17/ContentTypes/<entityId>.config` XML (`Variations=Culture`, deterministic GUIDs), `delivery-api/types.ts` interfaces, and Bellissima Lit Web Components (`UmbLitElement`).

## AX Self-Correction & Failure Recovery

- **`UMBRACO_LEGACY_ANGULARJS_BLOCKED` / `UMBRACO_LEGACY_MANIFEST_BLOCKED` (`guard-modern-umbraco.mjs`)**: Replace `angular.module("umbraco")` and legacy `package.manifest` entries with `umbraco-package.json` and Lit Web Components (`UmbLitElement`); use `dxc-umbraco-legacy` (`umbraco-legacy`) only for Umbraco 8/10/13 maintenance.
- **Load-Balanced Split-Brain**: Verify only one node holds `ServerRole = SchedulingPublisher` with `SqlMainDomLock`, and confirm `DatabaseServerMessenger` instruction polling is healthy across `Subscriber` nodes.
- **UTC Date Drift**: Enable `Umbraco:CMS:Runtime:UtcDates = true` and replace local `DateTime.Now` usage with `DateTimeOffset.UtcNow`.

## Deterministic Verification

Run the modern Umbraco architecture verifier against a target project or fixture:

```bash
node plugins/platforms/umbraco/dxc-umbraco/skills/umbraco-17-lts-compose/scripts/verify-modern-architecture.mjs --fixture benchmarks/fixtures/umbraco-17-bellissima
```

Confirm `"ok": true`, `"targetFramework": "net10.0"`, and `"generation": "modern"` before proceeding to deployment.
