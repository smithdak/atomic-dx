# SitecoreAI & XM Cloud Modern Rules (`dxc-sitecore`)

1. **Content SDK 1.x+ Only**: Build headless SitecoreAI and XM Cloud applications exclusively with `@sitecore-content-sdk/nextjs` (1.x+) and Next.js App Router. Never introduce `@sitecore-jss/*`, `Sitecore.Mvc`, or `Glass.Mapper` in modern projects.
2. **Experience Edge & Context ID**: Configure `sitecore.config.ts` with `SITECORE_EDGE_CONTEXT_ID` (never hardcoded). Prefer Experience Edge GraphQL and Sitecore CLI Serialization (SCS) over legacy Unicorn/TDS or direct SQL/CM coupling.
3. **OrderCloud Role Separation**: Enforce `OrderEditAfterSubmit` or `OrderAdmin` on every post-checkout order mutation, line-item adjustment, or cancellation endpoint. Never grant `Shopper` post-submission write privileges.
4. **Marketer & Developer MCP Safety**: Before deleting or unpublishing any item via `sc-marketer` or `sc-developer`, run a mandatory content referrer check. Require explicit human approval for destructive mutations and production personalization rollouts.
5. **Multisite & Structured Data**: Resolve sites deterministically in `sitecore.config.ts` and Next.js middleware, and emit schema.org JSON-LD per locale and site host.
