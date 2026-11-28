---
name: sitecore-ordercloud-b2b
description: "Sitecore OrderCloud headless B2B and B2C commerce: Buyer Groups, Product Collections, strict OrderEditAfterSubmit and OrderAdmin post-checkout roles, and ERP/OMS webhooks."
---

# Sitecore OrderCloud B2B/B2C Commerce (`sitecore-ordercloud-b2b`)

Architect and validate **Sitecore OrderCloud** headless B2B and B2C commerce flows with strict RBAC security profiles, Fortune 500 **Buyer Groups**, **Cost Centers**, **cXML/OCI PunchOut**, **LTL freight**, and resilient **ERP/OMS** event webhooks.

## When to Use

- Designing OrderCloud security profiles, API clients, Buyer Organizations, **Cost Centers**, and **Approval Rules**.
- Modeling **Buyer Groups** (contract pricing, catalog visibility, async bulk budget uploads) and **Product Collections** (bundles, subscriptions, registries).
- Implementing **Avalara/Vertex Tax Exemption Certificates**, **LTL dimensional freight & split-shipments**, **Ariba/Coupa cXML/OCI PunchOut**, or **ERP outage circuit-breakers**.
- Auditing post-checkout order mutation endpoints (`OrderEditAfterSubmit` / `OrderAdmin`) and `X-oc-hash` webhooks.

## Core B2B & RBAC Workflow

1. **Enforce Post-Checkout RBAC Separation**:
   - Validate role assignments with `node plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-ordercloud-b2b/scripts/check-ordercloud-roles.mjs --self-test` (or `--fixture <dir>`).
   - **Mandatory Rule**: Any middleware, CSR, or OMS worker that modifies, cancels, splits, or patches an order *after* submission MUST authenticate with `OrderEditAfterSubmit` or `OrderAdmin`.
   - **Never** assign `OrderEditAfterSubmit` or `OrderAdmin` to public `Shopper` security profiles; `Shopper` tokens remain restricted to pre-submit (`Unsubmitted`) cart actions.
2. **Buyer Groups, Cost Centers, Approval Rules & Bulk Budgets**:
   - Map B2B accounts to `BuyerGroup` assignments controlling `PriceSchedule` tiers, `Catalog` visibility, and `CostCenter` spend limits.
   - Enforce `ApprovalRule` expressions (order threshold, non-contract SKU, margin floor) before submission.
   - Process asynchronous bulk customer budget uploads via staged blob ingestion, idempotent `BudgetAssignment` batch workers, and dead-letter retry queues.
3. **Product Collections & Tax Exemption Certificates**:
   - Model curated `ProductCollection` entries typed as `bundle`, `subscription` (renewal cadence in `xp`), or `registry` (shared BOMs).
   - Integrate **Avalara CertCapture / Vertex** in `OrderCalculate` integration events keyed by `Buyer.ID` and ship-to jurisdiction, attaching verified exemption token references to `OrderWorksheet` without exposing raw tax IDs in browser storage.
4. **LTL Freight, Split-Shipment & cXML/OCI PunchOut**:
   - Store dimensional LTL metadata (`FreightClass`, `NmfcCode`, `PalletCount`, `RequiresLiftgate`, `DockAppointment`) on `LineItem.xp` / `Order.xp` and route multi-origin fulfillment via split `OrderShipments`.
   - Implement **Ariba / Coupa cXML & OCI PunchOut**: validate `PunchOutSetupRequest`, issue a scoped buyer session JWT, return `PunchOutOrderMessage` cart lines, and reconcile incoming PO `OrderSubmit` payloads.
5. **Harden ERP/OMS Webhooks & Outage Circuit-Breakers**:
   - Verify every OrderCloud webhook (`order.submit`, `order.return`, `shipment.created`) via `X-oc-hash` HMAC-SHA256 against raw body bytes and key idempotent sync handlers by `Order.ID` + `EventID`.
   - During ERP maintenance or timeouts, open an integration circuit-breaker: serve cached `PriceSchedule` tiers + safety-stock rules and mark orders `xp.ErpSyncStatus = "PendingErpSync"` for deterministic replay.
   - Consult [references/b2b-ordercloud-enterprise.md](references/b2b-ordercloud-enterprise.md) for payload contracts, PunchOut flow, and circuit-breaker state transitions.

## AX Self-Correction & Failure Recovery

- **`Shopper` Post-Checkout Violation**: Remove `OrderEditAfterSubmit`/`OrderAdmin` from storefront `Shopper` profiles and isolate post-submit edits behind server-side OMS/CSR API routes.
- **Webhook `X-oc-hash` Failure**: Compute HMAC-SHA256 over the raw UTF-8 request stream using `ORDERCLOUD_WEBHOOK_SECRET` prior to JSON deserialization.
- **ERP Circuit-Breaker Open**: Flag captured orders with `PricingSource: "CachedSchedule"` and run reconciliation replay once ERP health probes recover.

## Guardrails

- Store `ORDERCLOUD_CLIENT_SECRET` strictly server-side; never expose client secrets or raw tax/payment credentials to browser code.
- Require explicit human confirmation before mutating live `BuyerGroup` pricing or production ERP webhook endpoints.
