# UCP, ACP & MCP Storefront Reference (2026)

## 1. UCP (`/.well-known/ucp`) Capability Matrix
- **discovery**: Merchant identity, supported currencies/locales, rate limits, and signing JWKS URI.
- **catalog**: Real-time SKU availability, variant attributes, B2B contract price book resolution.
- **cart / checkout**: Stateless quote calculation + stateful session handoff with idempotent line-item diffs.
- **b2b-quotes**: Account-scoped RFQ, PO approval chain, net-terms eligibility.

## 2. ACP Delegated Payment Token Contract
- Agent requests a single-use, merchant-bound, amount-capped token from the PSP vault (e.g. Stripe Shared Payment Token / Visa Intelligent Commerce / Mastercard Agent Pay).
- Merchant backend exchanges the delegated token directly with PSP server-to-server; raw PAN never enters merchant app memory or LLM logs.
- Required headers:
  - `Idempotency-Key`: UUIDv4 per checkout mutation
  - `X-ACP-Version`: `2026-01`
  - `X-Agent-Attestation`: signed caller identity token

## 3. MCP Storefront Tool Partitioning
| Tool Category | Examples | Approval Gate |
| :--- | :--- | :--- |
| `readOnlyTools` | `search_catalog`, `get_sku_inventory`, `preview_b2b_quote` | None (rate-limited) |
| `mutatingTools` | `upsert_cart_line`, `create_checkout_session`, `submit_order` | Human confirmation required on submit |
