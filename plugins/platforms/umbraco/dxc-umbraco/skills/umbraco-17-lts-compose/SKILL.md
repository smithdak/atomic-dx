---
name: umbraco-17-lts-compose
description: Umbraco 17 LTS (.NET 10, supported through late 2028) & 18 STS architecture, Content Delivery API, backoffice load balancing, UTC date handling, uSync/Deploy CI, Umbraco Compose GraphQL/Ingestion APIs, and @umbraco-cms/mcp-hosted.
---

# Umbraco 17 LTS (.NET 10) & Umbraco Compose Architecture

Use this skill when designing, configuring, or validating **Umbraco 17 LTS** (`.NET 10`, Long-Term Support through November 2028) or **Umbraco 18 STS** solutions, headless **Content Delivery API** endpoints, multi-server **load balancing**, **UTC date/time** enforcement, **uSync / Umbraco Deploy** CI pipelines, and **Umbraco Compose** orchestration.

## Core Architecture Standards

1. **Target Framework & Support Lifecycle**
   - Pin projects to `<TargetFramework>net10.0</TargetFramework>` for Umbraco 17 LTS (2025–2028 LTS window) and Umbraco 18 STS.
   - Consult [references/umbraco-2026-matrix.md](references/umbraco-2026-matrix.md) for exact release dates, EOL cutoffs, and package compatibility.

2. **Content Delivery API & Caching**
   - Enable `Umbraco:CMS:DeliveryApi` with scoped API keys (`UMBRACO_DELIVERY_API_KEY`) for preview and protected member/B2B segments.
   - Use output caching and webhook-driven cache invalidation (`Umbraco.Cms.Core.Notifications`) rather than polling.
   - Expose typed OpenAPI schemas for Next.js / Edge storefronts without leaking internal backoffice models.

3. **Backoffice Load Balancing & UTC Date/Time**
   - Enforce explicit server roles via `IServerRoleAccessor`: designate a single `SchedulingPublisher` instance for backoffice editing and content sync, and stateless `Subscriber` replicas for public traffic.
   - Store and serialize all publish, schedule, and commerce timestamps in **UTC** (`DateTimeOffset` / `UtcDateTime`); convert to editor or storefront time zones only at the presentation boundary.
   - Back distributed media with Azure Blob Storage or S3 and terminate TLS with sticky sessions only on the single `SchedulingPublisher` backoffice node.

4. **uSync & Umbraco Deploy CI/CD**
   - Version-control schema artifacts (`DocumentTypes`, `DataTypes`, `MediaTypes`, `Templates`) using **uSync** (`uSync/v17`) or **Umbraco Deploy** `.uda` files with `ImportOnFirstBoot` / `ExportOnSave` disabled in production.
   - Validate schema parity in CI before promoting to staging/production.

5. **Umbraco Compose (GraphQL & Ingestion APIs)**
   - Model cross-source orchestration in **Umbraco Compose** by pushing external PIM/ERP/DAM entities through the **Ingestion API** and querying unified collections via **Compose GraphQL**.
   - Keep `@umbraco-cms/mcp-hosted` pointed at non-production or approval-gated environments when inspecting schemas or triggering content workflows.

## Deterministic Verification

Run the modern Umbraco architecture verifier against a target project or fixture:

```bash
node ./scripts/verify-modern-architecture.mjs --fixture benchmarks/fixtures/umbraco-17-bellissima
```

Confirm `"ok": true`, `"targetFramework": "net10.0"`, and `"generation": "modern"` before proceeding to deployment.
