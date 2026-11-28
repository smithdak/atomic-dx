---
name: dxc-platform-selector
description: "Weighted DXP platform selection scorecard comparing SitecoreAI OrderCloud, Optimizely CMS 13 Commerce, Umbraco 17 LTS Commerce, and legacy EOL upgrade remediation paths."
---

# DXC Enterprise DXP & Commerce Platform Selector

Use this skill during presales architecture evaluations to produce an objective, weighted platform recommendation across modern SaaS/cloud-native DXPs and legacy EOL remediation tracks.

## 1. Modern Target Options vs. Legacy EOL Remediation

| Option | Best-Fit Profile | Key Stack & Differentiators |
| --- | --- | --- |
| **SitecoreAI + OrderCloud** | Global multi-brand OneWeb enterprise, deep personalization, complex B2B/B2C order orchestration | XM Cloud visual builder, Content SDK (`@sitecore-content-sdk/nextjs`), Edge GraphQL, API-first OrderCloud |
| **Optimizely CMS 13 + Commerce** | Experimentation-led digital teams, `.NET 10` PaaS/SaaS Core, Graph-driven delivery & B2B commerce | Visual Builder, Optimizely Graph, **Mark AI (formerly Opal)** agent workflows, Configured Commerce |
| **Umbraco 17 LTS + Commerce** | Mid-market / agile enterprise seeking low licensing TCO and full `.NET 10` extensibility | Bellissima Lit backoffice, Delivery API, Umbraco Compose, Umbraco Commerce, predictable open-core licensing |
| **Legacy EOL Remediation** | Existing estates on `net48` Sitecore XP, Optimizely CMS 12/Find, or Umbraco 13 AngularJS | Security/stabilization bridge (`*-legacy` / `*-migrate` packs) prior to headless cutover; never recommend legacy for net-new |

## 2. Weighted Presales Decision Criteria (100 Points)

Score each shortlisted candidate across six standardized dimensions:

1. **OneWeb Multi-Brand Tenant Density & Governance (20%)**: Ability to run 10–100+ brand sites with site-scoped cache invalidation, shared Atomic design-token overrides, locale fallback chains, and strict editorial isolation.
2. **B2B PunchOut, ERP & LTL Commerce Complexity (20%)**: Native or composable fit for Buyer Groups, Cost Centers, Approval Rules, Ariba/Coupa cXML/OCI PunchOut, Avalara/Vertex tax exemption certificates, NMFC LTL freight, ERP outage circuit-breakers, and UCP/ACP agentic checkout.
3. **Editorial Velocity, Experimentation & AEO/GEO Readiness (20%)**: Visual Builder / XM Cloud canvas velocity, SRM-safe experimentation, **Mark AI (formerly Opal)** / AI agent workflows, plus linked `@graph` JSON-LD (`FAQPage`, `HowTo`, `Product`, `Offer`) and `llms.txt` readiness.
4. **3-Year License + Cloud TCO (15%)**: Total 3-year SaaS subscription, PaaS compute and Edge/Graph query egress, implementation effort, and upgrade cadence (`net10.0` LTS vs. SaaS evergreen).
5. **Engineering Ecosystem & `.NET 10` / Next.js Edge Alignment (15%)**: Internal team mastery of Next.js App Router + TypeScript vs. `.NET 10` + Bellissima Lit / Spire `pnpm`.
6. **Migration & Legacy Bridge Risk (10%)**: Content/URL 301 parity tooling, schema codegen reuse (`atomic-dx generate`), and phased cutover risk from current estate.

## 3. Presales Qualification Guardrails

- **Never Recommend EOL Stacks for Net-New**: Any candidate proposing `net48`, `@sitecore-jss/*`, `EPiServer.Find`, or Umbraco AngularJS for greenfield work is automatically disqualified.
- **Disclose Tradeoffs Explicitly**: Pair every top-ranked recommendation with 3-year TCO drivers, required middleware (ERP circuit-breaker, PunchOut gateway), and legacy bridge prerequisites if migrating off EOL.

## 4. Deterministic Platform Scorecard Check

Run the weighted scorecard script to produce a reproducible recommendation payload:

```sh
node ./plugins/team/dxc-strategy-presales/skills/dxc-platform-selector/scripts/select-platform.mjs
```

Pass `--file <requirements.json>` for client-specific weighted scoring; the script emits JSON `{ ok, recommendedPlatform, rankedOptions, legacyRemediationNeeded }`.
