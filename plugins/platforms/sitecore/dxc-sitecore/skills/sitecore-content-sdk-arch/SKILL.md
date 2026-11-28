---
name: sitecore-content-sdk-arch
description: "SitecoreAI and XM Cloud architecture with @sitecore-content-sdk/nextjs 1.x+, Next.js App Router, Experience Edge, CLI serialization, multisite, and JSON-LD."
---

# Sitecore Content SDK Architecture (`sitecore-content-sdk-arch`)

Design, configure, and verify modern **SitecoreAI** and **XM Cloud** applications built on **Sitecore Content SDK 1.x+** (`@sitecore-content-sdk/nextjs`) and **Next.js App Router**.

## When to Use

- Bootstrapping or auditing a SitecoreAI or XM Cloud Next.js App Router storefront or corporate site.
- Configuring `sitecore.config.ts` (`defineConfig`) with Experience Edge (`SITECORE_EDGE_CONTEXT_ID`), multisite resolution, and `xmcloud.build.json`.
- Structuring Sitecore CLI Serialization (SCS) modules, Content SDK rendering host resolvers, and locale-aware schema.org JSON-LD metadata.

## Core Architecture Workflow

1. **Verify Modern SDK Baseline**:
   - Run `node plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-content-sdk-arch/scripts/check-content-sdk.mjs --fixture <dir>` to verify `@sitecore-content-sdk/nextjs` presence and ensure zero `@sitecore-jss/*`, `Sitecore.Mvc`, or `Glass.Mapper` dependencies remain.
2. **Configure `sitecore.config.ts` & Experience Edge**:
   - Export `defineConfig` from `@sitecore-content-sdk/nextjs/config`.
   - Bind `api.edge.contextId` to `process.env.SITECORE_EDGE_CONTEXT_ID` and `edgeUrl` to `https://edge-platform.sitecorecloud.io` (never commit literal context IDs).
   - Enable `multisite: { enabled: true, useCookieResolution: () => false }` when serving deterministic host-mapped multisite routes.
3. **Next.js App Router & Rendering Host Alignment**:
   - Align `xmcloud.build.json` `renderingHosts.nextjs` (`nodeVersion: "22.x"`, `buildCommand`, `runCommand`) with App Router server components (`src/app/[[...path]]/page.tsx`).
   - Keep layout/dictionary fetches inside server components using `SitecoreClient` and cache tags tied to Experience Edge publish webhooks.
   - Consult [references/sitecore-2026-matrix.md](references/sitecore-2026-matrix.md) for package, Node.js, and serialization matrices.
4. **Sitecore CLI Serialization (SCS) & JSON-LD**:
   - Organize serialized templates, renderings, and headless site definitions in feature-scoped `*.module.json` files managed via `dotnet sitecore ser`.
   - Emit structured `application/ld+json` (`Organization`, `WebSite`, `BreadcrumbList`, `Product`) from canonical route metadata without leaking preview-only fields.

## Guardrails

- Never install or import `@sitecore-jss/*` in a SitecoreAI Content SDK 1.x+ repository; the `PreToolUse` hook `guard-modern-sitecore.mjs` blocks legacy patterns.
- Never hardcode `SITECORE_EDGE_CONTEXT_ID` or preview tokens in client bundles or `xmcloud.build.json`.
