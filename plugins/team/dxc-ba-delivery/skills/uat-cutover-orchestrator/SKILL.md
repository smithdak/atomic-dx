---
name: uat-cutover-orchestrator
description: "Orchestrate UAT exit sign-off gates, go-live production cutover runbooks, DNS/CDN TTL lowering, redirect smoke checks, and time-boxed rollback triggers."
---

# UAT Sign-Off & Production Cutover Orchestrator

Use this skill during pre-launch UAT and go-live cutover weekends to coordinate business sign-off, technical readiness checks, sequenced DNS/CDN cutover, and deterministic rollback decisions.

## 1. Mandatory UAT Exit & Go/No-Go Gate

No launch window opens until all five entry criteria pass with named sign-off:

1. **Zero Open Sev-1 / Sev-2 Defects**: All checkout, login, search, and editorial publishing defects closed and regression-tested.
2. **Content & Redirect Freeze**: Production content migration parity signed off and 301 redirect map verified with zero chains or loops.
3. **DNS & CDN TTL Lowered**: DNS TTL lowered to `<= 60s` at least 24 hours prior to cutover.
4. **Security & Compliance**: PCI tokenized payment flow, security headers (`CSP`, `HSTS`), and consent banner verified in staging.
5. **Rollback Rehearsal**: Verified previous-origin routing or blue/green slot swap tested within the last 7 days.

## 2. Sequenced Cutover Runbook Phases

| Phase | Window | Key Checkpoints |
| --- | --- | --- |
| `T-24h` | Pre-cutover | Lower DNS TTL, freeze schema/content, confirm on-call war-room roster |
| `T-0` | Cutover | Switch CDN/DNS origin, warm edge cache, execute synthetic checkout + redirect smoke suite |
| `T+30m` | Hypercare Gate | Evaluate 5xx error rate (`< 0.5%`), LCP (`< 2.5s`), order webhook success (`> 99.5%`) |
| `Rollback` | If gate fails | Trigger immediate blue/green or DNS origin revert if Sev-1 persists past 15 minutes |

## 3. Deterministic Cutover Gate Verification

Run the bundled cutover readiness checker to verify all pre-flight gates before opening the launch window:

```sh
node ./plugins/team/dxc-ba-delivery/skills/uat-cutover-orchestrator/scripts/check-cutover-gate.mjs
```

The checker emits JSON `{ ok, uatApproved, dnsTtlLowered, rollbackTested, goDecision }`.
