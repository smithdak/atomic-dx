---
name: sitecore-content-sdk-arch
description: "SitecoreAI and XM Cloud architecture with @sitecore-content-sdk/nextjs 1.x+, Next.js App Router, Experience Edge, CLI serialization, multisite, and JSON-LD."
---

# Sitecore Content SDK Architecture (`sitecore-content-sdk-arch`)

Design, configure, and verify modern **SitecoreAI** and **XM Cloud** applications built on **Sitecore Content SDK 1.x+** (`@sitecore-content-sdk/nextjs`) and **Next.js App Router**.

## When to Use

- Bootstrapping or auditing a SitecoreAI or XM Cloud Next.js App Router storefront (`sitecore.config.ts`, `xmcloud.build.json`).
- Governing OneWeb multi-brand tenant isolation, brand design-token resolution, and locale fallback chains.
- Structuring Sitecore CLI Serialization (SCS) modules, Content SDK rendering host resolvers, and locale-aware schema.org JSON-LD.

## Core Architecture Workflow

1. **Verify Modern SDK Baseline**:
   - Run `node plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-content-sdk-arch/scripts/check-content-sdk.mjs --fixture <dir>` to confirm `@sitecore-content-sdk/nextjs` presence and zero `@sitecore-jss/*`, `Sitecore.Mvc`, or `Glass.Mapper` dependencies.
2. **Configure `sitecore.config.ts` & Experience Edge**:
   - Export `defineConfig` from `@sitecore-content-sdk/nextjs/config`, binding `api.edge.contextId` to `process.env.SITECORE_EDGE_CONTEXT_ID` and `edgeUrl` to `https://edge-platform.sitecorecloud.io`.
   - Enable `multisite: { enabled: true, useCookieResolution: () => false }` for deterministic host-mapped multisite routing.
3. **Next.js App Router & Rendering Host Alignment**:
   - Align `xmcloud.build.json` `renderingHosts.nextjs` (`nodeVersion: "22.x"`, `buildCommand`, `runCommand`) with App Router server components (`src/app/[[...path]]/page.tsx`) using `SitecoreClient`.
   - Consult [references/sitecore-2026-matrix.md](references/sitecore-2026-matrix.md) for package, Node.js, and serialization matrices.
4. **Sitecore CLI Serialization (SCS) & JSON-LD**:
   - Organize templates, renderings, and headless site definitions in feature-scoped `*.module.json` files via `dotnet sitecore ser`.
   - Emit `application/ld+json` (`Organization`, `WebSite`, `BreadcrumbList`, `Product`) from published metadata only, escaping `<` as `\u003c`.

## OneWeb Multi-Brand Tenant Governance

- **Site-Scoped Experience Edge Cache Tags**: Tag server fetches with `site:<brand>:layout`, `site:<brand>:dict`, and `site:<brand>:route:<itemId>` so Edge publish webhooks purge only the changed tenant.
- **Brand Design-Token Resolution**: Resolve brand themes at the layout boundary via `siteInfo.name` -> CSS custom properties / Tailwind tokens (`data-brand="<slug>"`), avoiding per-brand component forks.
- **Locale Fallback Chains**: Configure deterministic site-scoped fallback (`fr-CA` -> `en-CA` -> `en-US`) in SCS site groupings and middleware, preventing cross-tenant content bleed.

## Atomic Codegen Pipeline

Compile canonical `schemas/atomic-content-model.schema.json` definitions into Content SDK 1.x+ artifacts with:

```bash
atomic-dx generate --model <path> --target sitecore --out <dir>
```

The generator outputs `types/atomic-fields.ts` (`Field<string>`, `RichTextField`, `ImageField`, `LinkField`), Next.js App Router React Server Components (`components/<PascalName>.tsx`) with ARIA constraints, and `serialization/atomic-model.module.json` SCS items.

## AX Self-Correction & Failure Recovery

- **`SITECORE_LEGACY_JSS_BLOCKED` / `SITECORE_LEGACY_MVC_BLOCKED` / `SITECORE_LEGACY_GLASS_BLOCKED` (`guard-modern-sitecore.mjs`)**: Remove `@sitecore-jss/*`, `Sitecore.Mvc`, or `Glass.Mapper` references and replace with `@sitecore-content-sdk/nextjs` (`SitecoreClient`, `defineConfig`). If maintaining Sitecore XP/XM 9–10.4, switch to the `dxc-sitecore-legacy` (`sitecore-legacy`) pack.
- **Preview-Token Leak**: Immediately rotate `SITECORE_EDGE_PREVIEW_KEY`, remove any `NEXT_PUBLIC_*` preview variables from client bundles, and isolate draft mode behind server-only HMAC-verified editorial routes.
- **Multisite Host Miss**: Verify `multisite.enabled: true` and `useCookieResolution: () => false`, confirm `x-forwarded-host` preservation across CDN/Edge proxies, and verify Next.js middleware matchers exclude `/_next`, `/api`, and static assets.

## Guardrails

- Never install or import `@sitecore-jss/*` in a SitecoreAI Content SDK 1.x+ repository; `guard-modern-sitecore.mjs` blocks legacy patterns.
- Never hardcode `SITECORE_EDGE_CONTEXT_ID` or preview tokens in client bundles or `xmcloud.build.json`.
