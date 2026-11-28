---
name: optimizely-cms11-12-maint
description: Optimizely CMS 11 (.NET Framework EOL Apr 10 2026), CMS 12 (.NET 8 EOL Nov 2026) stabilization, EPiServer.Find maintenance, and Commerce 14.46+ BinaryFormatter remediation.
---

# Optimizely CMS 11 / CMS 12 & Commerce 14 Stabilization

Stabilize and harden legacy Optimizely installations running **CMS 11** (`.NET Framework`, EOL April 10, 2026), **CMS 12** (`.NET 8`, EOL November 2026), **EPiServer.Find**, and **Commerce 14** (`14.x`) while eliminating blocking upgrade hazards.

## When to Apply
- Maintaining production Optimizely CMS 11 (`net48` / `packages.config`) or CMS 12 (`net8.0`) sites with security/patching constraints.
- Remediating `EPiServer.Commerce.Core` `14.x` serialization before `.NET 10` readiness (`14.46.0+` `BinaryFormatter` removal).
- Triaging legacy `EPiServer.Find` indexing backlogs, unified search projections, or ASP.NET MVC / WebForms stabilization.

## Stabilization & Remediation Rules
1. **EOL Posture & Risk Classification**:
   - **CMS 11 (`net48`)**: Reached Optimizely EOL on **April 10, 2026**. Restrict changes to critical security fixes and dual-step migration prep (CMS 11 -> CMS 12 -> CMS 13 or direct content export to SaaS CMS).
   - **CMS 12 (`net8.0`)**: Reaches `.NET 8` / Optimizely EOL in **November 2026**. Freeze net-new `EPiServer.Find` feature surface and prepare `.NET 10` upgrade prerequisites.
2. **Commerce 14 `BinaryFormatter` Remediation**:
   - Versions prior to `EPiServer.Commerce.Core` `14.46.0` rely on `BinaryFormatter` for serialized cart/order metafields or custom cache payloads, which throws `PlatformNotSupportedException` on `.NET 10`.
   - Upgrade Commerce 14 to **`14.46.0+`**, audit custom `ISerializable` / `BinaryFormatter` types, and convert custom meta-object serialization to `System.Text.Json`.
3. **EPiServer.Find Maintenance**:
   - Keep existing `SearchClient.Instance` / `IClient` conventions bounded, throttle bulk indexing jobs (`ContentIndexer.Instance`), and isolate legacy Find indexes from net-new architectural work.

## Verification Workflow
Run the legacy EOL and Commerce 14 remediation scanner on your target solution or fixture:

```bash
node plugins/platforms/optimizely/dxc-optimizely-legacy/skills/optimizely-cms11-12-maint/scripts/check-legacy-eol.mjs --fixture benchmarks/fixtures/optimizely-cms12-find
```

Consult `references/optimizely-legacy-matrix.md` for exact EOL dates, Commerce 14 patch milestones, and stabilization checklists.
