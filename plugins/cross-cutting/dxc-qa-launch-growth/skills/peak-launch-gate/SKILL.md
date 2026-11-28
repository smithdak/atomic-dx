---
name: peak-launch-gate
description: "Verify go-live production launch readiness across E2E checkout journeys, WCAG 2.2 AA accessibility, Core Web Vitals (LCP/INP/CLS), Black Friday peak load headroom, zero raw PAN leaks, and PCI/GDPR/OWASP security headers."
---

# Peak Launch Gate & Black Friday Readiness

Run a deterministic go/no-go verification suite before traffic cutover or seasonal peak events so commerce checkouts stay fast, accessible, resilient under surge concurrency, and compliant with security/privacy controls.

## 5-Pillar Release Gate

1. **E2E Checkout & Payment Resilience**
   - Verify guest, B2B PO, and ACP delegated-token checkout smoke tests pass end-to-end including tax fallback, shipping rate calculation, and webhook order confirmation.
   - Confirm zero raw PANs or secret tokens appear in client bundles, network traces, or application logs.

2. **WCAG 2.2 AA Accessibility**
   - Assert zero critical/serious axe violations across PDP, Cart, Checkout, and Account Approval flows.
   - Verify keyboard-only checkout completion, visible focus indicators, and `24x24px` minimum target spacing.

3. **Core Web Vitals & Black Friday Load Headroom**
   - Enforce mobile field/synthetic targets: `LCP <= 1800ms` (`<= 1000ms` cached shell), `INP <= 150ms`, `CLS <= 0.05`.
   - Require sustained load test headroom >= `3x` projected peak RPS with p99 error rate `< 0.1%` and zero origin cache-stampede regressions.

4. **PCI / GDPR / OWASP Security Headers**
   - Require `Strict-Transport-Security`, nonce-based `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and GDPR consent-mode gating (`ad_storage` / `analytics_storage` denied until opt-in where required).

## Deterministic Gate Execution

Run the launch gate verifier against the sample telemetry bundle or a `--file` release report:
```bash
node ./plugins/cross-cutting/dxc-qa-launch-growth/skills/peak-launch-gate/scripts/run-launch-gate.mjs --sample
```
