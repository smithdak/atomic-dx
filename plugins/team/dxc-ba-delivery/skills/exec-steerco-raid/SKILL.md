---
name: exec-steerco-raid
description: "Produce executive Steering Committee (SteerCo) RAG status packs and RAID registers (Risks, Assumptions, Issues, Dependencies) with owners, impact, and escalation dates."
---

# Executive SteerCo & RAID Governance

Use this skill to synthesize sprint telemetry, milestone burn-up, and delivery blockers into crisp executive Steering Committee (SteerCo) updates and auditable RAID logs.

## 1. Executive RAG & Milestone Discipline

1. **Objective RAG Criteria**:
   - `Green`: Critical path on schedule, zero unresolved Sev-1 blockers, burn rate within +/- 10% of plan.
   - `Amber`: Milestone variance 1–2 weeks OR external dependency approaching SLA breach with active mitigation.
   - `Red`: Launch date, budget ceiling, or compliance gate at risk; requires SteerCo decision in the current session.
2. **Decision-First Framing**: Open every SteerCo brief with Decisions Required, Milestone Status, and Top 3 Escalations before listing completed sprint tasks.

## 2. RAID Register Hygiene

Every entry in the RAID log (`Risk`, `Assumption`, `Issue`, `Dependency`) MUST carry:

| Field | Requirement |
| --- | --- |
| `id` & `type` | Unique ID (`R-01`, `A-02`, `I-03`, `D-04`) and RAID category |
| `severity` | `High`, `Medium`, or `Low` based on schedule/cost/security impact |
| `owner` | Named accountable role/person (Client IT, DXC Architect, Security Lead) |
| `dueDate` | Explicit ISO resolution or review deadline (`YYYY-MM-DD`) |
| `mitigation` | Concrete next action—never vague phrases like "monitor closely" |

## 3. Deterministic RAID Register Check

Validate any RAID JSON register for missing owners, due dates, or unmitigated high-severity items:

```sh
node ./plugins/team/dxc-ba-delivery/skills/exec-steerco-raid/scripts/check-raid-register.mjs
```

The checker emits JSON `{ ok, itemCount, highSeverityCount, unownedCount, overallRag }`.
