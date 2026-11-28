# Commerce Connect 15 & Configured Commerce Reference

## Product Comparison

| Dimension | Commerce Connect 15 | Configured Commerce |
| :--- | :--- | :--- |
| Runtime | `.NET 10` (`net10.0`) | `.NET 10` LTS (through 2029) |
| Core Packages | `EPiServer.Commerce.Core` `15.x` | Optimizely Configured Commerce SDK |
| Storefront | Custom Headless / Optimizely Graph | Spire CMS (`pnpm` React workspace) |
| Payment Abstraction | `IPaymentProcessor` (tokenized) | Payment Gateway + BNPL (Klarna, Affirm, Afterpay) |
| Shipment Abstraction | `IShipmentProcessor` (multi-warehouse / LTL) | Carrier Rate / Freight & Warehouse Handlers |
| Search Plane | Optimizely Graph | Configured Search + Elasticsearch fallback |
| Serialization | `System.Text.Json` only | `System.Text.Json` |

## Enterprise B2B Capabilities Matrix

| Capability | Implementation Standard | Failure / Fallback Contract |
| :--- | :--- | :--- |
| **cXML / OCI PunchOut** | Server-side `PunchOutSetupRequest` verification (Ariba/Coupa), scoped buyer token, `PunchOutOrderMessage` cart transfer, idempotent PO submit. | Reject expired/untrusted `SharedSecret`; log correlation ID without leaking buyer credentials. |
| **Tax Exemption Certificates** | Avalara CertCapture / Vertex ECM lookup by `CustomerId` + ship-to jurisdiction; attach `ExemptionCertificateId` to order tax call. | If certificate expired/missing, fall back to taxable calculation and emit `TAX_CERT_INVALID` warning. |
| **LTL Freight & Multi-Warehouse** | `IShipmentProcessor` / freight handlers carrying `FreightClass`, `NmfcCode`, `PalletCount`, `RequiresLiftgate`; split `OrderShipment` per `WarehouseId`. | On carrier timeout, apply deterministic table-rate fallback capped by weight/pallet tier and flag `FreightEstimatePending`. |
| **ERP Pricing Cache Fallback** | Maintain read-only Redis/distributed customer contract price snapshots (`TTL <= 4h`) keyed by `(CustomerId, Sku, Currency)`. | During ERP maintenance, tag line items `PricingSource: "FallbackCache"` and enqueue post-window reconciliation. |
| **Spire `pnpm` Hardening** | Pin Node/pnpm versions, enforce `pnpm install --frozen-lockfile`, validate widget props at compile time, keep all secrets server-side. | Block unpinned `npm`/`yarn` lockfiles or `NEXT_PUBLIC_`/`CLIENT_` secret exposure in CI. |

## PCI-DSS Guardrails

- Allowed fields: `PaymentToken`, `ProviderTransactionId`, `MaskedLastFour`, `ExpiryMonth`, `ExpiryYear`, `PaymentMethodName`.
- Forbidden fields: raw PAN, `CardNumber`, `CreditCardNumber`, `Cvv2`, `TrackData`.
- Never serialize payment objects with `BinaryFormatter` (removed in `.NET 10`) or `Newtonsoft.Json` in modern Commerce Connect 15 workflows.
