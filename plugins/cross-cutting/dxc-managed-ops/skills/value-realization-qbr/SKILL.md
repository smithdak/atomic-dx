---
name: value-realization-qbr
description: "Deliver executive Value Realization Quarterly Business Reviews (QBRs) with conversion, Core Web Vitals, search relevance, and editorial velocity KPI telemetry, ROI attribution, and prioritized optimization roadmaps."
---

# Value Realization & Executive QBR (`value-realization-qbr`)

Transform ongoing managed operations into measurable commercial growth through **Executive Quarterly Business Reviews (QBRs)** anchored in conversion, **Core Web Vitals**, **search relevance**, **editorial velocity**, and transparent **ROI attribution**.

## When to Use

- Preparing quarterly executive QBR scorecards comparing baseline vs post-launch business KPIs.
- Connecting technical telemetry (LCP/INP/CLS, Coveo/search CTR, zero-result rate, publish cycle time) to revenue conversion and cost-to-serve savings.
- Prioritizing the next-quarter optimization backlog using impact, confidence, effort, and Eval Scorecard drift metrics.
- Auditing QBR decks and JSON telemetry payloads for incomplete baselines or unsubstantiated ROI claims.

## 4-Pillar QBR Value Realization Workflow

1. **4-Domain Telemetry Baseline & Uplift Capture**
   - **Commerce Conversion**: Track checkout conversion rate (`baseline` vs `current`), average order value (AOV), and mobile cart abandonment reduction.
   - **Core Web Vitals (Field p75)**: Report mobile `LCP <= 2500ms` (target `<= 1800ms`), `INP <= 200ms`, and `CLS <= 0.10` tied to bounce/conversion correlation.
   - **Search Relevance & Merchandising**: Measure search click-through rate (`searchCTR`), search-assisted revenue share, and `zeroResultRatePct <= 2.0%`.
   - **Editorial Velocity**: Track median `draftToPublishMinutes` and new campaign page launch time (e.g., hours to minutes via Visual Builder / Content SDK).
2. **Transparent ROI Attribution Model**
   - Compute conservative net ROI: `(attributedIncrementalRevenue + measuredOpsSavings) / totalQuarterSpend`.
   - Separate verified A/B or holdout-backed revenue lift from seasonal traffic variance so finance and SteerCo stakeholders trust the numbers.
3. **Prioritized Next-Quarter Optimization Roadmap**
   - Rank top 3–5 initiatives for the upcoming quarter with explicit owner, target KPI delta, estimated effort, and dependency prerequisites.
   - Cross-reference `benchmarks/scorecard.json` to ensure AI/agentic workflows maintain healthy pass@1 uplift (`deltaPassAt1 >= 2.0`) without drift.
4. **Deterministic QBR Scorecard Gate**
   - Validate QBR telemetry completeness and ROI ratio with:
     `node ./plugins/cross-cutting/dxc-managed-ops/skills/value-realization-qbr/scripts/check-qbr-scorecard.mjs --sample`

## AX Self-Correction & Failure Recovery

- **`QBR_BASELINE_MISSING`**: Report lists current KPIs without pre-launch or prior-quarter baselines. Add verified baseline benchmarks before executive distribution.
- **`QBR_ROI_UNSUBSTANTIATED`**: ROI ratio `< 1.0` or omits cost denominator / attribution methodology. Reconcile incremental revenue and operational savings against actual quarterly spend.
- **`QBR_ROADMAP_UNPRIORITIZED`**: Next-quarter roadmap lacks ranked initiatives or measurable KPI targets. Populate `nextQuarterRoadmap` with owner, target metric, and priority rank.

## Guardrails

- Never extrapolate conversion lift from statistically invalid experiments (require `SRM p >= 0.01`).
- Anchor every executive QBR summary to verifiable telemetry exports rather than anecdotal support ticket counts.
