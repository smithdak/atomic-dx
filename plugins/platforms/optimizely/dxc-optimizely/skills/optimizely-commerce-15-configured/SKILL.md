---
name: optimizely-commerce-15-configured
description: Optimizely Commerce Connect 15 (.NET 10 IPaymentProcessor, IShipmentProcessor, System.Text.Json, PCI tokenization) and Configured Commerce (.NET 10 LTS, Spire pnpm, Elasticsearch, BNPL).
---

# Optimizely Commerce Connect 15 & Configured Commerce (.NET 10)

Engineer modern Optimizely commerce platforms on `.NET 10` (`net10.0`), covering **Commerce Connect 15** (customized PaaS commerce) and **Configured Commerce** (B2B SaaS/PaaS on `.NET 10` LTS through 2029).

## When to Apply
- Building payment gateways, shipping calculators, or order pipelines in **Commerce Connect 15** (`EPiServer.Commerce.Core` `15.x`).
- Customizing **Configured Commerce** storefronts with **Spire** (`pnpm`), `.NET 10` backend extensions, Elasticsearch fallback indexing, or BNPL providers.
- Verifying PCI-DSS compliance and serialization hygiene (`System.Text.Json`) before deployment.

## Commerce Connect 15 Rules
1. **Modern Payment & Shipping Contracts**: Implement `IPaymentProcessor` and `IShipmentProcessor` via dependency injection (`IServiceCollection`). Do not implement legacy `IPaymentPlugin` or `IShippingPlugin` patterns from Commerce 13/14.
2. **System.Text.Json Only**: Serialize all order groups, line items, carts, and payment metadata with `System.Text.Json` (`JsonSerializerOptions` source-generated or camelCase policies). Never introduce `BinaryFormatter` or `Newtonsoft.Json` in order workflows.
3. **PCI Zero Card Storage**: Store only PSP-issued payment tokens, masked last-four digits, and authorization IDs. Never store raw payment card numbers (PANs), CVV2 codes, or magnetic track data in Commerce properties, metafields, or SQL tables.

## Configured Commerce (.NET 10 LTS) Rules
1. **Runtime & Storefront**: Target `.NET 10` LTS (supported through 2029) for backend handlers/pipelines and use **Spire** CMS with `pnpm` workspaces for React storefront widgets.
2. **Search Fallback**: Configure Optimizely Graph / Commerce Search primarily and maintain Elasticsearch only as the explicit Configured Commerce fallback search provider.
3. **BNPL Tokenized Flows**: Integrate **Klarna**, **Affirm**, and **Afterpay** through hosted/tokenized redirect or delegated checkout sessions, preserving idempotency keys and human confirmation for autonomous agentic purchases.

## Verification Workflow
Run the PCI and `.NET 10` Commerce verifier against your solution or fixture:

```bash
node plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-commerce-15-configured/scripts/check-commerce15-pci.mjs --fixture benchmarks/fixtures/optimizely-cms13-graph
```

Review `references/commerce-15-configured-matrix.md` for `IPaymentProcessor` / `IShipmentProcessor` signatures and Spire `pnpm` build rules.
