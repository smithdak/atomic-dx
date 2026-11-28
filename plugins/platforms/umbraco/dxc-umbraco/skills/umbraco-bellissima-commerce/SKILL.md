---
name: umbraco-bellissima-commerce
description: Bellissima backoffice extensions using umbraco-package.json, TypeScript + Lit Web Components, and Management API plus Umbraco Commerce 17.3+/18.1+ store isolation, multi-currency exchange mapping, and Umbraco.Commerce.Testing.
---

# Bellissima Backoffice & Umbraco Commerce 17.3+ / 18.1+

Use this skill when building **Umbraco 17+** backoffice extensions with the **Bellissima** UI architecture (`umbraco-package.json`, TypeScript, **Lit Web Components**, UUI design tokens, and the **Management API**) or implementing **Umbraco Commerce 17.3+ / 18.1+** store-isolated B2B and multi-currency storefronts.

## Bellissima Extension, Context & Repository Architecture

1. **Manifest Contract (`umbraco-package.json`)**
   - Declare all backoffice extensions (`propertyEditorUi`, `dashboard`, `workspace`, `entityAction`, `modal`) in `umbraco-package.json`.
   - Never emit legacy `App_Plugins/*/package.manifest` or `angular.module("umbraco")` controllers; `guard-modern-umbraco.mjs` blocks AngularJS patterns in modern Umbraco projects.
2. **Lit Web Components & Context / Repository Pattern**
   - Extend `UmbLitElement` from `@umbraco-cms/backoffice/lit-element` and import Lit decorators (`@customElement`, `@property`, `@state`) from `@umbraco-cms/backoffice/external/lit`.
   - Resolve workspace, notification, and auth state via `this.consumeContext(...)` (`UMB_WORKSPACE_CONTEXT`, `UMB_NOTIFICATION_CONTEXT`, `UMB_AUTH_CONTEXT`) rather than global singletons.
   - Encapsulate backend calls inside `UmbRepositoryBase` + `UmbDataSource` classes consuming generated **Management API** OpenAPI clients (`/umbraco/management/api/v1/...`) with OAuth backoffice tokens; never issue unauthenticated direct `fetch` calls.
   - Render with Umbraco UI (`<uui-input>`, `<uui-button>`, `<uui-box>`) and dispatch `UmbPropertyValueChangeEvent` for property editors.

## Umbraco Commerce 17.3+ / 18.1+ B2B & Multi-Currency Standards

1. **Strict Store-Isolation Permissions & B2B Scoping**
   - Enforce per-store authorization using `UmbCommerceStorePermissionHandler`; never allow cross-store reads or mutations without explicit `storeId` tenant scoping.
   - Validate `StoreReadOnly` vs `StoreAdmin` claims on every custom Management API controller and MCP bridge.
   - Scope B2B buyer accounts, cost-center `OrderProperties`, approval states, and contract price lists strictly to their assigned `storeId`.
2. **Multi-Currency Exchange Mapping & Checkout Snapshots**
   - Configure base and allowed currencies per store with ISO-4217 codes and deterministic `IExchangeRateService` / `CurrencyExchangeRate` mappings.
   - Round all line-item, tax, and shipping totals using `Currency.DecimalPlaces` and persist immutable exchange-rate and tax snapshots at checkout finalization.
3. **Automated Verification with `Umbraco.Commerce.Testing`**
   - Cover `OrderCalculationPipeline`, tax providers, B2B tier discounts, and currency conversions using the `Umbraco.Commerce.Testing` harness before release.

## AX Self-Correction & Failure Recovery

- **`UMBRACO_LEGACY_ANGULARJS_BLOCKED` / `UMBRACO_LEGACY_MANIFEST_BLOCKED` (`guard-modern-umbraco.mjs`)**: Convert `package.manifest` and `angular.module("umbraco")` controllers into `umbraco-package.json` + `UmbLitElement` context/repository extensions, or switch to `dxc-umbraco-legacy` (`umbraco-legacy`) for Umbraco 8/10/13.
- **Cross-Store Data Bleed**: Reject any repository or Management API endpoint missing an explicit `storeId` filter and `UmbCommerceStorePermissionHandler` policy check.
- **Currency Rounding Mismatch**: Replace raw `decimal` rounding with `Currency.DecimalPlaces` and verify via `Umbraco.Commerce.Testing` pipeline assertions.

## Deterministic Verification

Scan the workspace or fixture to verify `.NET 10`, `umbraco-package.json`, Lit Web Components, and absence of legacy `App_Plugins` manifests:

```bash
node plugins/platforms/umbraco/dxc-umbraco/skills/umbraco-bellissima-commerce/scripts/check-bellissima.mjs --fixture benchmarks/fixtures/umbraco-17-bellissima
```
