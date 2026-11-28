---
name: agentic-checkout-ucp-acp
description: "Implement Universal Commerce Protocol (UCP) discovery, Agentic Commerce Protocol (ACP) delegated payment token checkout with zero raw PANs, and MCP Storefront bridges validated against commerce-contract.schema.json."
---

# Agentic Checkout: UCP, ACP & MCP Storefront Bridges

Build standards-compliant agentic commerce endpoints that allow external AI shopping agents to discover catalogs, assemble carts, and complete checkout safely without exposing raw payment credentials or bypassing enterprise order guardrails.

## Protocol Architecture (2026 Spine)

1. **UCP (Universal Commerce Protocol — Google / Shopify / Visa / Mastercard)**
   - Expose `/.well-known/ucp` capability manifest declaring supported capabilities (`discovery`, `catalog`, `cart`, `checkout`, `order-status`, `returns`, `b2b-quotes`).
   - Return canonical product offers, shipping options, tax estimates, and verifiable merchant identity claims.
   - Enforce strict schema versioning (`version: "2026-01"`) and signed capability digests.

2. **ACP (Agentic Commerce Protocol — OpenAI / Stripe / Meta)**
   - Implement stateful checkout session endpoints (`POST /acp/checkout_sessions`, `PATCH`, `POST /complete`) with mandatory `Idempotency-Key` headers.
   - Use **delegated payment tokens** (`delegated-token`) scoped to merchant, currency, and exact `maxAmount`; **never** accept, store, or transmit raw PANs or CVVs inside agent context or logs.
   - Redact PII fields (`cardNumber`, `cvv`, `ssn`, `taxId`) before telemetry or LLM trace persistence.

3. **MCP Storefront Bridge**
   - Partition tools cleanly into `readOnlyTools` (catalog search, stock lookup, contract quote read) and `mutatingTools` (cart add, checkout session create, order submit).
   - Gate `mutatingTools` behind `humanApprovalRequired: true` and enforce `agenticGuardrails.maxAutonomousOrderAmount` plus `requireHumanConfirmationForSubmit`.

## Implementation Workflow

1. Author or update the service contract matching `schemas/commerce-contract.schema.json`.
2. Verify protocol coverage and PCI safety deterministically before deployment:
   ```bash
   node ./plugins/cross-cutting/dxc-agentic-commerce/skills/agentic-checkout-ucp-acp/scripts/validate-agentic-feed.mjs --sample
   ```
3. Inspect [references/ucp-acp-mcp-2026.md](references/ucp-acp-mcp-2026.md) for payload contracts, delegated token scopes, and B2B PO/quote extensions.

## Non-Negotiable Guardrails

- Reject any checkout payload with raw card digits or `paymentTokenization` outside `delegated-token`, `psp-hosted`, or `b2b-po-invoice`.
- Require `idempotencyKeyRequired: true` and `auditLogRequired: true` on all production checkout contracts.
- Never allow an autonomous agent to submit binding B2B purchase orders without buyer approval workflow verification.
