---
name: managed-sre-incident-ops
description: "Operate 24x7 Managed SRE SLA runbooks, multi-step synthetic monitoring, predictive downtime triage, OpenTelemetry and App Insights alerting, and zero-downtime cumulative security patching."
---

# 24x7 Managed SRE & Incident Ops (`managed-sre-incident-ops`)

Operate resilient **24x7 Managed SRE** support for enterprise DXPs and commerce platforms using error-budget SLOs, synthetic checkout monitoring, predictive downtime triage, **OpenTelemetry / Azure Application Insights** distributed tracing, and zero-downtime cumulative security patching.

## When to Use

- Defining 24x7 incident response SLAs (Sev-1/Sev-2 triage, escalation rotations, post-incident blameless RCAs).
- Configuring multi-region synthetic monitors (login, PDP, search, checkout submit) and predictive early-warning alerts before outages strike.
- Wiring OpenTelemetry (`OTLP`) spans, W3C `traceparent` propagation, and Application Insights KQL alert rules across BFF, CMS, and ERP integrations.
- Planning zero-downtime cumulative OS, .NET/Node.js, and CMS security patching with blue/green slot swaps and instant rollback probes.

## 4-Pillar Managed SRE Workflow

1. **24x7 Enterprise SLA & Error-Budget Runbooks**
   - Enforce tiered availability SLOs (`>= 99.95%` storefront/checkout) with explicit response targets (`Sev-1 <= 15m`, `Sev-2 <= 30m`) and automated PagerDuty/Opsgenie routing.
   - Track multi-window error-budget burn rate (`2%` budget consumed in `1h` -> page on-call; `5%` in `6h` -> freeze non-emergency deploys).
2. **Synthetic Monitoring & Predictive Downtime Triage**
   - Run 1-minute synthetic Playwright/HTTP transactions across critical revenue journeys (`homepage -> search -> PDP -> cart -> payment-intent`) from >=3 global regions.
   - Alert on leading predictive indicators *before* HTTP 5xx spikes: TLS certificate expiry `< 21 days`, connection-pool saturation `>= 80%`, Redis eviction surge, Service Bus dead-letter growth, and monotonic pod heap slope.
3. **OpenTelemetry & Application Insights Observability**
   - Propagate W3C `traceparent` across Next.js Edge/BFF, DXP APIs, Coveo, and ERP queues; index structured JSON logs with `correlationId` and `tenantSlug` (zero PII/PAN fields).
   - Maintain deterministic KQL alert rules for p95 latency drift, dependency timeout clusters, and webhook signature failures.
4. **Zero-Downtime Cumulative Security Patching**
   - Apply monthly cumulative CVE patches and runtime upgrades via staging slot/canary bake (`>= 15m` synthetic + OTel green check) followed by zero-downtime traffic swap and automated rollback on error-rate spike (`> 0.5%`).
   - Consult [references/sla-qbr-playbook.md](references/sla-qbr-playbook.md) for SLA tables, predictive alert thresholds, and QBR KPI formulas.
   - Validate readiness via:
     `node ./plugins/cross-cutting/dxc-managed-ops/skills/managed-sre-incident-ops/scripts/check-sla-readiness.mjs --sample`

## AX Self-Correction & Failure Recovery

- **`SLA_RESPONSE_TARGET_BREACH_RISK`**: Sev-1 response SLA exceeds `15` minutes or availability SLO `< 99.95%`. Tighten on-call paging escalation and enable multi-window burn-rate alerts.
- **`PREDICTIVE_ALERTING_BLIND_SPOT`**: Monitoring tracks only HTTP 500s without certificate, queue-depth, or connection-pool leading alerts. Add synthetic checkout probes and pre-saturation threshold rules.
- **`PATCH_ROLLBACK_UNVERIFIED`**: Cumulative security patch lacks blue/green slot swap or automated rollback smoke probe. Require staged canary verification before production cutover.

## Guardrails

- Never suppress or silence Sev-1 synthetic checkout alerts during peak campaigns; mute only verified maintenance windows with pre-approved change tickets.
- Redact customer PII and payment tokens from all OpenTelemetry span attributes and log sinks.
