---
name: dxc-platform-selector
description: "Weighted DXP platform selection scorecard comparing SitecoreAI OrderCloud, Optimizely CMS 13 Commerce, Umbraco 17 LTS Commerce, and legacy EOL upgrade remediation paths."
---

# DXC Enterprise DXP & Commerce Platform Selector

Use this skill during presales architecture evaluations to produce an objective, weighted platform recommendation across modern SaaS/cloud-native DXPs and legacy EOL remediation tracks.

## 1. Modern Target Options vs. Legacy EOL Remediation

| Option | Best-Fit Profile | Key Stack & Differentiators |
| --- | --- | --- |
| **SitecoreAI + OrderCloud** | Global multi-brand enterprise, deep personalization, complex B2B/B2C order orchestration | XM Cloud visual builder, Content SDK (`@sitecore-content-sdk/nextjs`), Edge GraphQL, API-first OrderCloud |
| **Optimizely CMS 13 + Commerce** | Experimentation-led digital teams, `.NET 10` PaaS/SaaS Core, Graph-driven delivery | Optimizely Graph, Opal AI workflows, unified Content + Experimentation + Configured Commerce |
| **Umbraco 17 LTS + Commerce** | Mid-market / agile enterprise seeking low licensing TCO and full `.NET 10` extensibility | Bellissima Lit backoffice, Delivery API, Umbraco Commerce, predictable open-core licensing |
| **Legacy EOL Remediation** | Existing estates on `net48` Sitecore XP, Optimizely CMS 12/Find, or Umbraco 13 AngularJS | Security/stabilization bridge (`*-migrate` packs) prior to headless cutover; never recommend legacy for net-new |

## 2. Weighted Presales Decision Criteria (100 Points)

Score each shortlisted candidate across six standardized dimensions:

1. **Multi-Brand & Localization Governance (20%)**: Tenant isolation, shared component libraries, workflow approvals.
2. **Commerce & Agentic Checkout Readiness (20%)**: B2B contract pricing, composable OMS/ERP, UCP/ACP readiness.
3. **Editorial Velocity & Experimentation (20%)**: Visual page builder, A/B testing, native personalization.
4. **Total Cost of Ownership & Licensing Fit (15%)**: 3-year SaaS license + hosting + implementation effort.
5. **Engineering Ecosystem & `.NET` / Edge Alignment (15%)**: Internal team skills, Next.js vs. `.NET 10` maturity.
6. **Migration / Legacy Bridge Risk (10%)**: Content/URL parity tooling and upgrade path from current estate.

## 3. Deterministic Platform Scorecard Check

Run the weighted scorecard script to produce a reproducible recommendation payload:

```sh
node ./plugins/team/dxc-strategy-presales/skills/dxc-platform-selector/scripts/select-platform.mjs
```

The script outputs JSON `{ ok, recommendedPlatform, rankedOptions, legacyRemediationNeeded }` based on weighted scores.
