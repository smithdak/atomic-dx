# Umbraco 17 LTS & Bellissima (Modern) Rules

- **Target Runtime**: Target `.NET 10` (`net10.0`) for **Umbraco 17 LTS** (supported through late 2028) and **Umbraco 18 STS**. Never emit `net8.0` or `.NET Framework` (`net48`) patterns.
- **Backoffice Extensions (Bellissima)**: Author all backoffice UI in TypeScript + **Lit Web Components** (`UmbLitElement`, `@umbraco-cms/backoffice/external/lit`, UUI components) registered via `umbraco-package.json` and talking to the **Management API**.
- **Strict Anti-Legacy Guardrail**: Never generate AngularJS (`angular.module("umbraco")`, `$scope`, `App_Plugins/*/package.manifest` AngularJS views/controllers). If a legacy AngularJS project is detected, switch to `dxc-umbraco-legacy`.
- **UTC & Load Balancing**: Persist and query all timestamps in UTC (`DateTimeOffset` / `UtcDateTime`); configure dedicated Scheduling Publisher + Subscriber roles for horizontal scale.
- **Commerce & MCP Safety**: Enforce Umbraco Commerce 17.3+/18.1+ store-isolation permissions, test with `Umbraco.Commerce.Testing`, and require human approval before mutating live Content/Commerce via MCP.
