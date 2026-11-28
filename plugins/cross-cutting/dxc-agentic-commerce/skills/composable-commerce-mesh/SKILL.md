---
name: composable-commerce-mesh
description: "Design MACH composable commerce mesh contracts connecting ERP, PIM, OMS, Avalara tax, and PSP gateways (SAP S/4HANA, Dynamics 365, NetSuite, Adyen, Stripe, Shopify Plus, commercetools, Sitecore OrderCloud) with idempotent outbox webhooks."
---

# Composable Commerce Mesh Contracts

Architect event-driven integration boundaries across **ERP**, **PIM**, **OMS**, **Tax**, and **Payment Service Providers (PSPs)** so checkout remains resilient when downstream back-office systems throttle or undergo maintenance.

## Integration Domain Boundaries

| Domain | Systems | Primary Contract | Sync Pattern |
| :--- | :--- | :--- | :--- |
| **Commerce Core** | Sitecore OrderCloud, commercetools, Shopify Plus | Cart, LineItem, Promotion, CheckoutSession | Sync API + Edge Cache |
| **ERP / Finance** | SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite | CustomerAccount, PriceBook, Invoice, Ledger | Async Outbox + DLQ |
| **PIM / DAM** | Akeneo, inriver, Sitecore Content Hub | MasterSKU, VariantTree, LocaleAttributes | Incremental Delta Webhook |
| **OMS / Fulfillment** | Fluent Commerce, Manhattan, OrderCloud OMS | InventoryATP, SplitShipment, RMA | Event Stream + Reservation TTL |
| **Tax & Compliance** | Avalara AvaTax, Vertex | TaxQuoteRequest, ExemptionCert, CommitDoc | Sync Quote / Async Commit |
| **Payments (PSP)** | Adyen, Stripe | PaymentIntent, DelegatedToken, WebhookHMAC | Idempotent Token Exchange |

## Resilience & Idempotency Checklist

1. **Transactional Outbox + Idempotency Keys**: Pair every order-submit or inventory-decrement mutation with a deterministic `idempotencyKey` (`orderId:attemptSeq`) and persist outbox events atomically.
2. **Tax Fallback Policy**: If Avalara or Vertex exceeds 450 ms during peak checkout, fall back to deterministic regional tax tables and enqueue reconciliation before invoice capture.
3. **PSP Webhook Verification**: Verify Adyen HMAC signatures and Stripe `Stripe-Signature` headers using raw request buffers before parsing JSON; enforce replay-window rejection (`<= 300s`).
4. **B2B Account & PO Routing**: Enforce buyer spending limits, cost-center codes, and approval-state transitions (`PendingApproval -> Approved -> Captured`) before ERP order release.

## Deterministic Verification

Validate your mesh topology, outbox idempotency, and PSP tokenization posture:
```bash
node ./plugins/cross-cutting/dxc-agentic-commerce/skills/composable-commerce-mesh/scripts/validate-mesh-contract.mjs --sample
```
