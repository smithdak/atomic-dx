# Sitecore 2026 Modern Stack Matrix (SitecoreAI / XM Cloud / Content SDK 1.x+)

## Runtime & Package Matrix

| Layer | Supported Modern Standard | Notes |
| --- | --- | --- |
| DXP Platform | SitecoreAI / XM Cloud | SaaS-first composable CMS + Experience Edge delivery |
| Headless SDK | `@sitecore-content-sdk/nextjs` `^1.0.0` | Replaces `@sitecore-jss/sitecore-jss-nextjs` |
| Web Framework | Next.js 15+ (App Router), React 19 | Server Components + Edge-ready middleware |
| Node.js Runtime | Node 22.x LTS | Configured in `xmcloud.build.json` `renderingHosts.nextjs.nodeVersion` |
| Content Delivery | Experience Edge (`edge-platform.sitecorecloud.io`) | Authenticated via `SITECORE_EDGE_CONTEXT_ID` |
| Item Serialization | Sitecore CLI Serialization (`dotnet sitecore ser`) | `sitecore.json` + feature `*.module.json` |
| Commerce | Sitecore OrderCloud | Headless API-first B2B/B2C with webhooks & buyer groups |

## Configuration Checklist

1. **`sitecore.config.ts`**:
   - Imports `defineConfig` from `@sitecore-content-sdk/nextjs/config`.
   - Uses `process.env.SITECORE_EDGE_CONTEXT_ID` and `defaultSite` / `defaultLanguage`.
   - Configures `multisite.enabled: true` for multi-brand or multi-region hostnames.
2. **`xmcloud.build.json`**:
   - Declares `renderingHosts.nextjs` with `nodeVersion: "22.x"`, `buildCommand`, `runCommand`.
   - Keeps `postActions.actions.warmUpCm` scoped to valid rendering endpoints.
3. **Structured Data (JSON-LD)**:
   - Render canonical `https://schema.org` JSON-LD in App Router server components using published Experience Edge fields only.
   - Escape `<` as `\u003c` when serializing JSON-LD inside `<script type="application/ld+json">`.
