---
name: optimizely-12-to-13-bridge
description: Step-by-step Optimizely CMS 12 and Commerce 14 to CMS 13 and Commerce Connect 15 (.NET 10) upgrade blueprint including Visual Builder and Opti ID.
---

# Optimizely CMS 12 / Commerce 14 -> CMS 13 / Commerce Connect 15 Upgrade Blueprint

Execute a phased, zero-downtime upgrade from **Optimizely CMS 12 (`net8.0`)** and **Commerce 14 (`14.x`)** to **Optimizely CMS 13 (`net10.0`)**, **Commerce Connect 15 (`15.x`)**, **Visual Builder**, **Optimizely Graph**, and **Opti ID**.

## When to Apply
- Planning or executing a full platform upgrade from CMS 12 / Commerce 14 to CMS 13 / Commerce Connect 15.
- Sequencing prerequisite patches (`EPiServer.Commerce.Core` `14.46.0+`), `.NET 10` SDK retargeting, Opti ID identity cutover, and Visual Builder adoption.

## Phased Upgrade Blueprint
1. **Phase 1 — Pre-Upgrade Remediation on CMS 12 (`net8.0`)**:
   - Patch `EPiServer.Commerce.Core` to `14.46.0+` to strip `BinaryFormatter` and convert serialized cart/order payloads to JSON.
   - Inventory and schedule replacement of `EPiServer.Find` with `Optimizely.Graph.Client`.
   - Resolve all `[Obsolete]` CMS 12 / ASP.NET Core 8 warnings before bumping TFM.
2. **Phase 2 — `.NET 10` (`net10.0`) & Package Cutover**:
   - Retarget `<TargetFramework>net10.0</TargetFramework>` across all web and class library `.csproj` files.
   - Upgrade `EPiServer.CMS` to `13.x`, `EPiServer.Commerce.Core` to `15.x`, and adopt `IPaymentProcessor` / `IShipmentProcessor` with `System.Text.Json`.
   - Remove `EPiServer.Find` packages and activate Optimizely Graph synchronization.
3. **Phase 3 — Opti ID & Visual Builder Enablement**:
   - Transition legacy ASP.NET Identity / custom OIDC logins to **Opti ID** SSO for editors and administrators.
   - Introduce **Visual Builder** Experience types, Blueprints, and Elements alongside existing `PageData` templates so editorial teams migrate incrementally.
4. **Phase 4 — Cutover & Smoke Verification**:
   - Validate Graph query parity, Commerce checkout idempotency, and zero `BinaryFormatter` runtime exceptions in DXP staging before production swap.

## Verification Workflow
Generate the structured upgrade blueprint for any CMS 12 / Commerce 14 project:

```bash
node plugins/platforms/optimizely/dxc-optimizely-legacy/skills/optimizely-12-to-13-bridge/scripts/plan-12-to-13-upgrade.mjs --fixture benchmarks/fixtures/optimizely-cms12-find
```

Review `references/cms12-to-13-upgrade-blueprint.md` for phase exit gates, rollback checkpoints, and Opti ID migration mapping.
