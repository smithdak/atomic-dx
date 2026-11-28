# OrderCloud Fortune 500 B2B Enterprise Playbook

Reference architecture for high-volume B2B OrderCloud deployments (multi-tier Buyer Organizations, Cost Centers, Approval Rules, Avalara/Vertex Tax Exemptions, LTL Freight, cXML/OCI PunchOut, and ERP Outage Circuit-Breakers).

## 1. Buyer Hierarchy, Cost Centers & Async Bulk Budget Uploads

| Entity | Responsibility | Governance & Scale Pattern |
| --- | --- | --- |
| `Buyer` + `UserGroup` | Legal operating account & department segmentation | Map 1:1 with ERP Customer Master ID (`Buyer.xp.ErpAccountId`). |
| `BuyerGroup` | Contract `PriceSchedule`, `Catalog`, & `ProductCollection` entitlements | Never assign `OrderEditAfterSubmit` or `OrderAdmin` to buyer `Shopper` profiles. |
| `CostCenter` | Department/project budget caps & GL accounting codes | Bind `CostCenter.xp.MonthlyBudgetCents` and track remaining balance server-side on `OrderSubmit`. |
| `ApprovalRule` | Automated hold rules before order submission | Evaluate `Order.Total > CostCenter.xp.AutoApproveCap`, non-contract SKUs, or hazmat flags. |
| Async Bulk Budget Upload | High-volume quarterly/annual ERP budget CSV/JSON imports | Stage upload in private blob storage -> enqueue chunked worker jobs (max 200 records/batch) -> idempotent `PUT /buyers/{id}/spendingaccounts` -> dead-letter queue for malformed `CostCenterID` rows. |

## 2. Tax Exemption Certificates (Avalara / Vertex)

1. Store only the certificate reference ID, issuing jurisdiction, expiration UTC timestamp, and exemption reason code on `Buyer.xp.TaxExemption` (never store raw SSN/EIN scans in OrderCloud `xp`).
2. Inside the `OrderCalculate` Checkout Integration Event:
   - Inspect `OrderWorksheet.Order.ShippingAddressID` / ship-to state + `Buyer.ID`.
   - Query Avalara CertCapture or Vertex ECM for an active certificate matching jurisdiction and `utcNow < expiresAt`.
   - Pass the verified exemption certificate ID in the tax calculation request (`exemptionNo` / `ExemptionCertificateId`), recording `TaxExemptApplied: true` and `CertificateId` on `Order.xp`.
3. If the certificate is expired or unverified for the ship-to state, calculate standard sales tax and surface a deterministic `TAX_CERT_EXPIRED_OR_MISSING` banner in checkout.

## 3. LTL / Freight Dimensional Shipping & Split-Shipment Fulfillment

| Field (`LineItem.xp` / `Shipment.xp`) | Type | Purpose |
| --- | --- | --- |
| `FreightClass` | `string` (`"50"`..`"500"`) | NMFC freight classification for LTL carrier rating. |
| `NmfcCode` | `string` | National Motor Freight Classification commodity code. |
| `WeightLbs` / `DimensionsIn` | `number` / `{ l, w, h }` | Dimensional weight calculation and palletization grouping. |
| `PalletCount` | `number` | Triggers LTL threshold routing when total weight > 150 lbs or `PalletCount >= 1`. |
| `RequiresLiftgate` / `DockAppointment` | `boolean` | Accessorial surcharges in `ShippingRates` integration event. |
| `OriginWarehouseId` | `string` | Groups line items into distinct `OrderShipments` per fulfillment node (`OrderAdmin` / `ShipmentAdmin`). |

- **Split-Shipment Rule**: Partition `OrderWorksheet.LineItems` by `OriginWarehouseId` + fulfillment mode (`Parcel` vs `LTL`). Persist separate `Shipment` records referencing `OrderShipment` line allocations so partial carrier tracking updates never overwrite sibling shipments.

## 4. cXML / OCI PunchOut (Ariba & Coupa)

| Step | Protocol / Direction | Implementation Contract |
| --- | --- | --- |
| 1. Setup | Buyer Procurement -> Middleware (`POST /punchout/cxml/setup` or OCI) | Verify shared secret / `BuyerCookie` + `From/Credential`, resolve `BuyerGroup` + `CatalogID`, return `StartPage` URL with single-use opaque session token (TTL <= 15m). |
| 2. Browse | Procurement Browser -> Storefront | Exchange single-use token server-side for scoped `Shopper` JWT (`CatalogReader`, `Unsubmitted` cart only); render PunchOut mode header (`Return to Requisition`). |
| 3. Cart Return | Storefront -> Buyer Procurement (`PunchOutOrderMessage` / OCI form POST) | Serialize line items (`SupplierPartID`, `UnitPrice`, `Currency`, `Classification`, `Quantity`) without executing payment; clear temporary cart lock. |
| 4. PO Submit | Procurement -> Middleware (`cXML OrderRequest` -> OrderCloud `OrderSubmit`) | Validate PO number idempotency (`xp.ExternalPoNumber`), apply `BuyerGroup` contract price check, verify `OrderCalculate`, and submit order under server PO integration client. |

## 5. ERP Outage Circuit-Breaker & Webhook Verification

- **Webhook Integrity**: Verify `X-oc-hash` (Base64 HMAC-SHA256 of raw UTF-8 body using `ORDERCLOUD_WEBHOOK_SECRET`) before parsing JSON. Deduplicate on `(EventID, Order.ID)`.
- **Circuit-Breaker States**:
  - `Closed`: Live ERP `OrderCalculate` pricing & inventory checks (`timeout <= 2500ms`).
  - `Open` (triggered after 5 consecutive ERP 5xx/timeouts in 30s): Serve last-known-good `PriceSchedule` cache (`TTL <= 4h`) + safety-stock thresholds; tag order `xp.PricingSource = "FallbackCache"` and `xp.ErpSyncStatus = "PendingErpSync"`; enqueue exponential-backoff replay job.
  - `HalfOpen` (after 60s cooldown): Probe single non-mutating ERP health/quote call before restoring `Closed`.
