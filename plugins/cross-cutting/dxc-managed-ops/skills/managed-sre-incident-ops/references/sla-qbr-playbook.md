# Managed SRE SLA, Predictive Alerting & Value Realization QBR Playbook

## 1. 24x7 Enterprise SLA & Error-Budget Matrix

| Severity | Definition | Response SLA | Mitigation Target | Notification Cadence |
| :--- | :--- | :--- | :--- | :--- |
| **Sev-1 (Critical)** | Storefront down, checkout blocked, or payment/auth outage | `<= 15 min` | `<= 2 hours` | Every `30 min` |
| **Sev-2 (High)** | Degraded search, CMS publish stall, or regional latency > 3s | `<= 30 min` | `<= 4 hours` | Every `60 min` |
| **Sev-3 (Medium)** | Non-blocking editorial UI defect or isolated batch job retry | `<= 4 hours` | `<= 2 business days` | Daily summary |

## 2. Predictive Downtime Signals (OpenTelemetry & App Insights)

- **TLS / Secret Expiry**: Alert at `30d`, `21d`, and page at `7d` before cert or client-secret rotation deadline.
- **Connection Pool / Thread Exhaustion**: Trigger warning at `75%` and pre-emptive scale-out at `80%` sustained for `5m`.
- **Queue / Webhook Backlog**: Alert when Service Bus dead-letter count `> 0` or ERP sync lag `> 120s`.
- **Zero-Downtime Patch Gate**: Deploy cumulative patch to staging slot -> run synthetic suite + OTel error-rate check for `15m` -> swap VIP -> hold warm previous slot `60m` for 1-click rollback.

## 3. Value Realization QBR KPI Formulas

- **Conversion Uplift**: `((currentConvRate - baselineConvRate) / baselineConvRate) * 100`
- **Search Relevance Health**: Track `searchCTR` improvement and `zeroResultRatePct` reduction (`<= 2.0%` target).
- **Editorial Velocity**: Measure median `draftToPublishMinutes` reduction and campaign launch lead-time compression.
- **Net ROI Attribution**: `(incrementalRevenue + operationalSavings) / totalPlatformAndManagedOpsSpend >= 1.0x`.
