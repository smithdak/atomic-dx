# Commerce Connect 15 & Configured Commerce Reference

## Product Comparison

| Dimension | Commerce Connect 15 | Configured Commerce |
| :--- | :--- | :--- |
| Runtime | `.NET 10` (`net10.0`) | `.NET 10` LTS (through 2029) |
| Core Packages | `EPiServer.Commerce.Core` `15.x` | Optimizely Configured Commerce SDK |
| Storefront | Custom Headless / Optimizely Graph | Spire CMS (`pnpm` React workspace) |
| Payment Abstraction | `IPaymentProcessor` (tokenized) | Payment Gateway + BNPL (Klarna, Affirm, Afterpay) |
| Shipment Abstraction | `IShipmentProcessor` | Carrier Rate / Freight Handlers |
| Search Plane | Optimizely Graph | Configured Search + Elasticsearch fallback |
| Serialization | `System.Text.Json` only | `System.Text.Json` |

## PCI-DSS Guardrails
- Allowed fields: `PaymentToken`, `ProviderTransactionId`, `MaskedLastFour`, `ExpiryMonth`, `ExpiryYear`, `PaymentMethodName`.
- Forbidden fields: raw PAN, `CardNumber`, `CreditCardNumber`, `Cvv2`, `TrackData`.
- Never serialize payment objects with `BinaryFormatter` (removed in `.NET 10`) or `Newtonsoft.Json` in modern Commerce Connect 15 workflows.
