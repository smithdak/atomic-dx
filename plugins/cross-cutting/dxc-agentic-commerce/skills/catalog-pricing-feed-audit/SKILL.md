---
name: catalog-pricing-feed-audit
description: "Audit master SKU and variant trees, B2B contract price books, volume tier breaks, and real-time ATP inventory freshness for UCP/ACP agentic commerce feeds."
---

# Catalog, B2B Pricing & Real-Time Feed Audit

Guarantee that product hierarchies, customer-specific B2B contract price tiers, and real-time Available-to-Promise (ATP) inventory signals remain deterministic and consistent before publishing to storefronts or AI shopping agents.

## Audit Dimensions

1. **SKU & Variant Tree Integrity**
   - Every sellable leaf variant MUST map to a valid parent product (`parentId`), unique `sku`, canonical `gtin`/`mpn` identifier, and explicit unit-of-measure (`EA`, `CASE`, `PALLET`).
   - Reject orphan variants, duplicate option-combination tuples (`color + size`), or negative/zero dimensions on freight-shipped SKUs.

2. **B2B Contract Pricing & Volume Tiers**
   - Validate `priceBookId` precedence (`accountContract > segmentTier > baseList`).
   - Enforce monotonic non-overlapping quantity breaks (`minQty` ascending, `unitPrice <= previousTierPrice`, ISO-4217 currency consistency).
   - Verify minimum order quantities (`moq`) and case-pack increments (`orderIncrement`) are exposed in machine-readable feed attributes so agents never propose invalid fractional quantities.

3. **Real-Time Inventory & Feed Freshness**
   - Require `atpUpdatedAt` timestamps within SLA (`<= 300` seconds for high-velocity B2C, `<= 900` seconds for B2B warehouse feeds).
   - Flag discrepancies between backorderable flags and `availableQty <= 0` so checkout agents quote accurate ship-date windows.

## Verification Workflow

Run the deterministic feed auditor against the sample catalog or a `--file` feed export:
```bash
node ./plugins/cross-cutting/dxc-agentic-commerce/skills/catalog-pricing-feed-audit/scripts/audit-catalog-feed.mjs --sample
```

Inspect every non-zero `staleInventoryCount` or overlapping tier break before enabling UCP/ACP agent discovery.
