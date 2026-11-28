---
name: umbraco-13-to-17-bridge
description: End-to-end Umbraco 13 LTS to Umbraco 17 LTS (.NET 10) + Bellissima Lit migration playbook, App_Plugins AngularJS rewrite mapping, and database cutover checklist.
---

# Umbraco 13 LTS -> Umbraco 17 LTS (.NET 10 + Bellissima) Upgrade Bridge

Use this skill when executing an end-to-end **Umbraco 13 LTS (`.NET 8`)** to **Umbraco 17 LTS (`.NET 10`)** upgrade bridge, rewriting AngularJS `App_Plugins` extensions into **Bellissima Lit Web Components**, or running the **database cutover checklist**.

## Migration Playbook

1. **Pre-Flight Schema & Extension Freeze**
   - Run `audit-umbraco-legacy.mjs` to capture every `App_Plugins/*/package.manifest` property editor, dashboard, and C# handler.
   - Verify Umbraco 13.x is on the latest cumulative patch and export baseline uSync / Deploy schema snapshots plus a full SQL Server backup.

2. **Runtime & Package Upgrade (`.NET 8` -> `.NET 10`)**
   - Update `<TargetFramework>net8.0</TargetFramework>` to `<TargetFramework>net10.0</TargetFramework>` and bump `Umbraco.Cms` to `17.x` (`Umbraco.Commerce` to `17.3+` if present).
   - Migrate legacy `IComponent` / `ComponentComposer` hooks to `INotificationAsyncHandler<T>`, replace obsolete synchronous `IContentService` calls with async equivalents, and audit `DateTime` properties for **UTC (`DateTimeOffset`)** normalization.

3. **AngularJS -> Bellissima Lit Rewrite Mapping**
   - Replace every `App_Plugins/*/package.manifest` with `umbraco-package.json` (`propertyEditorUi`, `dashboard`, `workspace`).
   - Rewrite `angular.module("umbraco")` controllers into TypeScript **Lit Web Components** extending `UmbLitElement` (`@umbraco-cms/backoffice/lit-element`) and calling the **Management API** instead of `$http` / `contentResource`.
   - Preserve exact property editor `alias` and persisted JSON/string value shapes so existing content rows deserialize cleanly without destructive data migration.

4. **Database Cutover & Smoke Checklist**
   - Run unattended Umbraco database schema migrations against a staging restore of production SQL Server before cutover.
   - Rebuild Examine indexes, verify Content Delivery API responses, validate scheduled publish UTC timestamps, and confirm zero `package.manifest` files remain.
   - After cutover, switch active tooling from `dxc-umbraco-legacy` to `dxc-umbraco`.

## Deterministic Cutover Planner

```bash
node ./scripts/plan-13-to-17-cutover.mjs --fixture benchmarks/fixtures/umbraco-13-eol
```
