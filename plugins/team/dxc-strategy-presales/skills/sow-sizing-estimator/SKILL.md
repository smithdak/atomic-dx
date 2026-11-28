---
name: sow-sizing-estimator
description: "Inspect repository footprints and estimate Statement of Work (SOW) workstreams, complexity tiers, role staffing, and phased migration effort deterministically."
---

# SOW Sizing & Codebase Footprint Estimator

Use this skill to ground presales Statement of Work (SOW) estimates in empirical repository signals rather than gut feel. It inspects project manifests, framework targets, and extension folders to classify complexity and decompose workstreams.

## 1. Footprint Inspection Signals

When sizing an existing digital estate or greenfield starter, inspect five deterministic indicators:

1. **Platform & Generation Markers**:
   - `sitecore.config.ts`, `xmcloud.build.json`, `@sitecore-content-sdk` -> Modern SitecoreAI.
   - `packages.config`, `net48`, `Sitecore.Kernel` -> Legacy Sitecore XP (triggers remediation workstream).
   - `Optimizely` + `net10.0` vs. `EPiServer.Find` + `net8.0` -> Modern CMS 13 vs. Legacy CMS 12.
   - `Umbraco` + `Client/` (`umbraco-package.json`) vs. `App_Plugins/` (`package.manifest`) -> Modern Umbraco 17 vs. Legacy Umbraco 13.
2. **Complexity Tier Classification**:
   - `standard`: single-site modern stack, <= 15 templates/components, no legacy bridge.
   - `enterprise`: multi-brand or commerce-enabled modern stack with external ERP/PIM integrations.
   - `remediation`: legacy EOL runtime (`net48`, `EPiServer.Find`, AngularJS `App_Plugins`) requiring upgrade bridge + parity verification.

## 2. Standard SOW Workstream Decomposition

Every SOW estimate breaks effort into discrete, testable workstreams:

- **Discovery & Architecture** (`strategy`, `architect`): target blueprints, ADR log, security/isolation review.
- **Atomic Design & Content Modeling** (`ux`, `frontend`): canonical `atomic-content-model.schema.json` + design tokens.
- **Platform & Integration Engineering** (`dev`): CMS templates, Edge/Graph/Delivery API, commerce contracts.
- **Migration & SEO Parity** (`migration`, `ba`): ETL scripts, 301 redirect parity, content validation.
- **QA, WCAG & Launch Gate** (`qa`, `growth`): automated E2E checkout, CWV/LCP, PCI/GDPR verification.

## 3. Running the Footprint Estimator

Run `estimate-footprint.mjs` against any target repository or benchmark fixture directory:

```sh
node ./plugins/team/dxc-strategy-presales/skills/sow-sizing-estimator/scripts/estimate-footprint.mjs --dir ./benchmarks/fixtures/sitecore-ai-content-sdk
```

The script outputs JSON `{ ok, platformGuess, complexityTier, estimatedWorkstreams }` for immediate inclusion in SOW sizing tables.
