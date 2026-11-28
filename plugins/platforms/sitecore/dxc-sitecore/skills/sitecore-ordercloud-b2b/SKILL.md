---
name: sitecore-ordercloud-b2b
description: "Sitecore OrderCloud headless B2B and B2C commerce: Buyer Groups, Product Collections, strict OrderEditAfterSubmit and OrderAdmin post-checkout roles, and ERP/OMS webhooks."
---

# Sitecore OrderCloud B2B/B2C Commerce (`sitecore-ordercloud-b2b`)

Architect and validate **Sitecore OrderCloud** headless B2B and B2C commerce flows with strict RBAC security profiles, **Buyer Groups**, **Product Collections**, and reliable **ERP/OMS** event webhooks.

## When to Use

- Designing OrderCloud security profiles, API clients, and B2B buyer organization hierarchies.
- Modeling **Buyer Groups** (contract pricing, catalog visibility, approval workflows) and **Product Collections** (bundles, recurring subscriptions, gift/project registries).
- Auditing post-checkout order modification endpoints or configuring **ERP/OMS** integration webhooks.

## Core Implementation Workflow

1. **Enforce Post-Checkout RBAC Separation**:
   - Validate all OrderCloud role assignments with `node plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-ordercloud-b2b/scripts/check-ordercloud-roles.mjs --self-test` (or `--fixture <dir>`).
   - **Mandatory Rule**: Any integration, middleware, or CSR workflow that modifies, cancels, splits, or patches an order *after* submission MUST authenticate with `OrderEditAfterSubmit` or `OrderAdmin` roles.
   - **Never** assign `OrderEditAfterSubmit` or `OrderAdmin` to public `Shopper` security profiles; `Shopper` tokens are restricted to pre-submit cart (`Unsubmitted`) operations only.
2. **Model Buyer Groups & Catalog Entitlements**:
   - Group B2B accounts into Buyer Organizations with explicit `BuyerGroup` assignments driving `PriceSchedule` overrides, `Catalog` visibility, and `ApprovalRule` thresholds.
   - Store `ORDERCLOUD_CLIENT_SECRET` exclusively in server-side middleware / Next.js Route Handlers; storefront clients receive scoped anonymous or authenticated JWTs with minimal roles.
3. **Configure Product Collections**:
   - Model curated groupings using Product Collections typed for `bundle` (kitted SKUs with collective fulfillment), `subscription` (cadence + renewal metadata in `xp`), or `registry` (shared buyer wishlists/project BOMs).
4. **Harden ERP/OMS Webhooks**:
   - Verify every OrderCloud webhook (`order.submit`, `order.return`, `shipment.created`) using the `X-oc-hash` HMAC-SHA256 signature header against the configured webhook secret before dispatching to ERP/OMS queues.
   - Ensure idempotent order-sync handlers keyed by `Order.ID` and `EventID`.

## Guardrails

- Reject any security profile that pairs `Shopper` with post-checkout order mutation privileges or exposes `ORDERCLOUD_CLIENT_SECRET` to browser code.
- Always require explicit human confirmation before altering live Buyer Group pricing or production ERP webhook endpoints.
