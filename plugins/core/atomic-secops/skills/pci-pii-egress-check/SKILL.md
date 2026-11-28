---
name: pci-pii-egress-check
description: "Verify PCI DSS and GDPR PII compliance across agent commerce payloads, telemetry logs, and fixtures, ensuring delegated payment tokens replace raw card numbers and secrets."
---

# PCI DSS & PII Egress Verification

Use this skill when auditing checkout contracts, UCP/ACP agentic commerce payloads, analytics schemas, or test fixtures to guarantee zero raw payment card numbers (PANs), CVVs, unmasked PII, or live credentials cross agent boundaries.

## 1. Mandatory PCI & Delegated Token Rules

1. **Zero Raw Cardholder Data**: Never place 13–19 digit payment card numbers, magnetic-stripe track data, or CVV/CVC codes in agent prompts, MCP tool arguments, JSON fixtures, or log streams.
2. **Delegated Payment Tokens Only**: Agentic checkout flows (ACP / UCP / Stripe / Adyen) MUST exchange tokenized payment references (`delegatedToken`, `paymentIntentId`, or PSP vault IDs) with `pciSafe: true` assertions.
3. **Synthetic Test Hygiene**: In unit tests or hook verifiers, construct synthetic test numbers dynamically at runtime or use masked formats (`****-****-****-1111`) so static repositories remain strictly clean.

## 2. GDPR / PII Minimization & Egress Controls

- **Checkout & Analytics Contracts**: Strip or hash direct identifiers (`email`, `phone`, `streetAddress`, `postalCode`) before emitting events to third-party CDP/GA4 endpoints.
- **Consent Gate Enforcement**: Analytics and personalization tags MUST respect region-aware consent state (`analytics_storage`, `ad_user_data`) before firing external egress.
- **Secret Hygiene**: Ensure live cloud keys, payment secret keys, and PEM private keys live exclusively in vault-backed runtime environment variables—never in committed JSON or markdown.

## 3. Deterministic Egress & PCI Payload Check

Validate a JSON payload or directory for raw Luhn-valid card numbers, live key prefixes, or unmasked PII fields:

```sh
node ./plugins/core/atomic-secops/skills/pci-pii-egress-check/scripts/check-egress-hygiene.mjs
```

The checker emits JSON `{ ok, scannedFiles, panFindings, secretFindings, piiWarnings }` and exits non-zero if any raw PAN or secret token is detected.
