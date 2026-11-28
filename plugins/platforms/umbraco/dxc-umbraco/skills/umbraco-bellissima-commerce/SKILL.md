---
name: umbraco-bellissima-commerce
description: Bellissima backoffice extensions using umbraco-package.json, TypeScript + Lit Web Components, and Management API plus Umbraco Commerce 17.3+/18.1+ store isolation, multi-currency exchange mapping, and Umbraco.Commerce.Testing.
---

# Bellissima Backoffice & Umbraco Commerce 17.3+ / 18.1+

Use this skill when building **Umbraco 17+** backoffice extensions with the **Bellissima** UI architecture (`umbraco-package.json`, TypeScript, **Lit Web Components**, UUI design tokens, and the **Management API**) or implementing **Umbraco Commerce 17.3+ / 18.1+** multi-store storefronts.

## Bellissima Extension Architecture

1. **Manifest Contract (`umbraco-package.json`)**
   - Declare all backoffice extensions (`propertyEditorUi`, `dashboard`, `workspace`, `entityAction`, `modal`) in `umbraco-package.json`.
   - Never emit legacy `App_Plugins/*/package.manifest` or `angular.module("umbraco")` controllers; the `PreToolUse` hook blocks AngularJS patterns in modern Umbraco projects.

2. **TypeScript + Lit Web Components**
   - Extend `UmbLitElement` from `@umbraco-cms/backoffice/lit-element` and import Lit decorators from `@umbraco-cms/backoffice/external/lit`.
   - Consume Umbraco UI (`<uui-input>`, `<uui-button>`, `<uui-box>`) and dispatch `UmbPropertyValueChangeEvent` for property editors.
   - Communicate with the backend exclusively through generated **Management API** OpenAPI clients (`/umbraco/management/api/v1/...`), authenticating via OAuth backoffice tokens.

## Umbraco Commerce 17.3+ / 18.1+ Standards

1. **Strict Store-Isolation Permissions**
   - Enforce per-store role boundaries using Umbraco Commerce store permission policies (`UmbCommerceStorePermissionHandler`); never allow cross-store read/write queries without explicit tenant `storeId` scoping.
   - Validate `StoreReadOnly` vs `StoreAdmin` claims on every custom Management API controller and MCP bridge.

2. **Multi-Currency Exchange Mapping**
   - Configure base and allowed currencies per store with deterministic ISO-4217 currency codes and explicit `ExchangeRate` mapping services (`IExchangeRateService` / `CurrencyExchangeRate`).
   - Round monetary calculations using `Currency.DecimalPlaces` and persist order prices with immutable currency snapshots at checkout finalization.

3. **Automated Verification with `Umbraco.Commerce.Testing`**
   - Write integration and pricing-pipeline unit tests using the `Umbraco.Commerce.Testing` test harness (`OrderCalculationPipeline`, tax providers, discount rules, and currency conversion).

## Deterministic Verification

Scan the workspace or fixture to verify `.NET 10`, `umbraco-package.json`, Lit Web Components, and absence of legacy `App_Plugins` manifests:

```bash
node ./scripts/check-bellissima.mjs --fixture benchmarks/fixtures/umbraco-17-bellissima
```
