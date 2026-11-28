---
name: dxc-edge-storefront
description: "Build multi-brand Next.js App Router storefronts with Partial Prerendering (PPR), ISR, webhook cacheTag invalidation, edge cart state, and sub-second LCP performance budgets."
---

# Composable Edge Storefront (Next.js App Router)

Engineer high-throughput, multi-brand headless storefronts targeting sub-second Largest Contentful Paint (LCP <= 1,000 ms on edge-cached PDP/PLP routes) while keeping tenant isolation and personalized cart state crisp.

## Architecture Blueprint

1. **Multi-Brand Tenant Routing (`middleware.ts`)**
   - Resolve `host` + `accept-language` to `{ brandId, locale, currency }` via an immutable edge lookup map, rewriting internally to `/_sites/[brand]/[locale]/...`.
   - Never leak cross-brand cookies or shared `Cache-Control` keys; include `brandId` in every `unstable_cache` / `'use cache'` key and `cacheTag`.

2. **ISR + Partial Prerendering (PPR) Split**
   - Keep the static shell (navigation chrome, hero media, PDP core specs, structured JSON-LD) statically pre-rendered at the edge.
   - Stream dynamic user/account islands (live ATP stock badge, B2B contract price, mini-cart count) inside `<Suspense>` boundaries using short-lived edge state (`HttpOnly`, `SameSite=Lax` signed cart session cookie).

3. **Webhook `cacheTag` / `revalidateTag` Invalidation**
   - Require signed HMAC verification on CMS/PIM publish webhooks (`POST /api/revalidate`).
   - Emit fine-grained tags (`brand:${brand}:sku:${sku}`, `brand:${brand}:page:${slug}`) instead of global `revalidatePath('/')` flushes that cause origin stampedes.

4. **Performance Budgets**
   - Edge TTFB <= 120 ms, LCP <= 1,000 ms, CLS <= 0.05, first-load client JS <= 140 KB gzipped.
   - Preload the single LCP hero image with `priority` and explicit `sizes` + aspect ratio.

## Deterministic Budget Check

Run the storefront budget verifier against the built-in sample or a `--file` storefront manifest:
```bash
node ./plugins/cross-cutting/dxc-composable-fe/skills/dxc-edge-storefront/scripts/check-storefront-budget.mjs --sample
```
