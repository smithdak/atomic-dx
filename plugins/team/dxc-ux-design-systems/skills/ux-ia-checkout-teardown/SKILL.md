---
name: ux-ia-checkout-teardown
description: "Audit information architecture, multi-brand mega-navigation, faceted PLP search discovery, and guest or B2B checkout funnel friction with conversion heuristics."
---

# UX Information Architecture & Checkout Teardown

Use this skill when auditing existing storefront UX or designing high-converting navigation, category discovery, and checkout flows for enterprise B2C and B2B engagements.

## 1. Information Architecture & Discovery Heuristics

1. **Top-Level Navigation Budget**: Keep primary mega-nav categories <= 7 top-level items with clear user-intent grouping rather than internal org-chart mirroring.
2. **Faceted PLP Filtering**: Surface the top 4–6 high-signal attributes (price, availability, compatibility, brand) above the fold; preserve filter state in URL query parameters for shareability and crawl-budget control (`noindex` on deep multi-facet combinations).
3. **Zero-Result & Typeahead Recovery**: Search typeahead must render SKU matches, category shortcuts, and editorial guides within 200ms, with spell-correction and popular-category fallback on zero hits.

## 2. Checkout Funnel Friction Audit

Evaluate checkout steps against five conversion-critical checks:

| Checkpoint | B2C / Guest Target | B2B Contract Target |
| --- | --- | --- |
| Account Gate | Guest checkout default; optional post-order account creation | Role-aware SSO + PO/quote-to-order flow |
| Address Entry | Single-field autocomplete + billing-same-as-shipping default | Pre-approved ship-to directory + cost-center selector |
| Shipping & Tax | Upfront carrier ETA + zip-code estimator in cart drawer | Freight/LTL scheduling + tax-exemption certificate lookup |
| Payment UX | Express wallets + tokenized PSP fields (zero raw card storage) | Net-30/PO terms + delegated payment token support |
| Error Recovery | Inline field validation preserving entered values | Clear credit-limit or approval-workflow escalation message |

## 3. Deterministic Checkout IA Audit

Run the bundled heuristic checker to verify IA depth, guest checkout support, and tokenized payment compliance:

```sh
node ./plugins/team/dxc-ux-design-systems/skills/ux-ia-checkout-teardown/scripts/check-checkout-ia.mjs
```

The checker emits JSON `{ ok, maxNavDepth, guestCheckoutEnabled, frictionScore, recommendations }`.
