---
name: optimizely-commerce-15-configured
description: Optimizely Commerce Connect 15 (.NET 10 IPaymentProcessor, IShipmentProcessor, System.Text.Json, PCI tokenization) and Configured Commerce (.NET 10 LTS, Spire pnpm, Elasticsearch, BNPL).
---

# Optimizely Commerce Connect 15 & Configured Commerce (.NET 10)

Engineer modern Optimizely commerce platforms on `.NET 10` (`net10.0`), covering **Commerce Connect 15** (customized PaaS commerce) and **Configured Commerce** (B2B SaaS/PaaS on `.NET 10` LTS through 2029).

## When to Apply

- Building payment gateways, shipping calculators, or order pipelines in **Commerce Connect 15** (`EPiServer.Commerce.Core` `15.x`).
- Customizing **Configured Commerce** B2B storefronts with **Spire** (`pnpm`), `.NET 10` backend extensions, Elasticsearch fallback indexing, or tokenized BNPL providers.
- Implementing **cXML/OCI PunchOut**, **tax exemption certificates**, **LTL freight & multi-warehouse fulfillment**, and **ERP pricing cache fallbacks**.

## Commerce Connect 15 Rules

1. **Modern Payment & Shipping Contracts**: Implement `IPaymentProcessor` and `IShipmentProcessor` via dependency injection (`IServiceCollection`). Do not implement legacy `IPaymentPlugin` or `IShippingPlugin` patterns from Commerce 13/14.
2. **System.Text.Json Only**: Serialize all order groups, line items, carts, and payment metadata with `System.Text.Json` (`JsonSerializerOptions` source-generated or camelCase policies). Never introduce `BinaryFormatter` or `Newtonsoft.Json` in order workflows.
3. **PCI Zero Card Storage**: Store only PSP-issued payment tokens, masked last-four digits, and authorization IDs. Never store raw payment card numbers (PANs), CVV2 codes, or magnetic track data in Commerce properties, metafields, or SQL tables.

## Configured Commerce (.NET 10 LTS) & Spire Hardening

1. **Runtime & Spire `pnpm` Workspace Hardening**: Target `.NET 10` LTS (through 2029) for backend handlers/pipelines and **Spire** CMS with `pnpm` (`pnpm install --frozen-lockfile`, strict TypeScript widget props, SSR-safe hydration, and zero secret env vars in React bundles).
2. **Search Fallback**: Configure Optimizely Graph / Commerce Search primarily and retain Elasticsearch solely as the explicit Configured Commerce fallback search provider.
3. **BNPL Tokenized Flows**: Integrate **Klarna**, **Affirm**, and **Afterpay** via hosted/tokenized redirect or delegated checkout sessions with idempotency keys and human approval for autonomous agentic purchases.

## Enterprise B2B: PunchOut, Tax Exemption, LTL & ERP Fallback

- **B2B PunchOut (cXML / OCI)**: Authenticate Ariba/Coupa `PunchOutSetupRequest` payloads server-side, open a customer-scoped Configured Commerce session, emit `PunchOutOrderMessage` requisition carts, and reconcile incoming POs idempotently.
- **Tax Exemption Certificates**: Validate Avalara/Vertex exemption certificates keyed by B2B Customer ID and ship-to jurisdiction before invoking tax calculation; persist only the exemption token/status on order metadata.
- **LTL Freight & Multi-Warehouse Fulfillment**: Extend `IShipmentProcessor` / carrier rate handlers with NMFC freight class, pallet counts, liftgate/dock flags, and warehouse-split `OrderShipment` routing.
- **ERP Pricing Cache Fallback**: During ERP maintenance windows, serve read-only cached customer tier prices (`PricingSource: "FallbackCache"`) with bounded TTL and trigger post-window order price reconciliation.

## AX Self-Correction & Failure Recovery

- **`OPTIMIZELY_PCI_CARD_STORAGE_BLOCKED` / `OPTIMIZELY_UNSAFE_BINARYFORMATTER` / `OPTIMIZELY_NEWTONSOFT_COMMERCE_BLOCKED` (`guard-modern-optimizely.mjs`)**: Strip any raw card persistence (`CardNumber`, `Cvv2`, `TrackData`) in favor of `IPaymentProcessor` PSP tokens, and migrate `Newtonsoft.Json` / `BinaryFormatter` order serialization to `System.Text.Json`.
- **Spire `pnpm` Drift**: Run frozen-lockfile builds and move ad-hoc DOM scripts into typed Spire Blueprint widgets.
- **ERP Maintenance Timeout**: Activate the circuit-breaker pricing cache fallback and queue PO submission for idempotent replay.

## Verification Workflow

Run the PCI and `.NET 10` Commerce verifier against your solution or fixture:

```bash
node plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-commerce-15-configured/scripts/check-commerce15-pci.mjs --fixture benchmarks/fixtures/optimizely-cms13-graph
```

Review [references/commerce-15-configured-matrix.md](references/commerce-15-configured-matrix.md) for B2B PunchOut, LTL freight, ERP fallback, and Spire `pnpm` matrices.
