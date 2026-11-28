---
name: umbraco-angularjs-inventory
description: Deterministic scanner inventorying App_Plugins/*/package.manifest AngularJS property editors, dashboards, angular.module("umbraco") controllers, and legacy C# services ahead of Umbraco 17 LTS.
---

# Umbraco AngularJS `App_Plugins` & Legacy Service Inventory

Use this skill to produce a deterministic inventory of legacy **Umbraco 8 / 10 / 13** backoffice customizations (`App_Plugins/*/package.manifest`, `angular.module("umbraco")` controllers, views, and legacy C# services) before planning a migration to **Umbraco 17 LTS (`.NET 10` + Bellissima Lit)**.

## Inventory Workflow

1. **Run the Deterministic Legacy Scanner**
   - Execute `audit-umbraco-legacy.mjs` against the target repository or fixture:
     ```bash
     node ./scripts/audit-umbraco-legacy.mjs --fixture benchmarks/fixtures/umbraco-13-eol
     ```
   - Inspect the emitted JSON report (`targetFramework`, `umbracoVersion`, `legacyManifests`, `angularControllers`, `legacyServices`, `eolRisk`).

2. **Classify `App_Plugins/*/package.manifest` Extensions**
   - Extract each `propertyEditors`, `dashboards`, `sections`, `parameterEditors`, and `javascript`/`css` entry from `package.manifest`.
   - Record every editor `alias`, backing value type (`STRING`, `JSON`, `TEXT`), and referenced AngularJS view/controller path.
   - Flag `angular.module("umbraco")` controllers using `$scope`, `editorService`, `contentResource`, or `notificationsService` so each can be mapped 1:1 to Bellissima Lit contexts and Management API clients.

3. **Catalog Legacy C# Services & Events**
   - Scan `.csproj` and `.cs` files for legacy patterns that require refactoring for `.NET 10` / Umbraco 17:
     - `IComponent` / `ComponentComposer` -> `INotificationAsyncHandler<T>`
     - Synchronous `IContentService.SaveAndPublishWithStatus` / obsolete `UmbracoContext` accessors
     - Legacy `PublishedContentModel` / `IPublishedValueFallback` signatures and Examine v3 custom indexers.

4. **Handoff to Cutover Bridge**
   - Pass the structured inventory output to `umbraco-13-to-17-bridge` to size rewrite effort and sequence database + schema cutover.
