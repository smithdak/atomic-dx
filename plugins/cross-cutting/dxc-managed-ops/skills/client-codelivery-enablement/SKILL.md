---
name: client-codelivery-enablement
description: "Establish collaborative client co-delivery governance, engineering handoff rubrics, editorial team training workshops, and zero-lock-in knowledge transfer readiness."
---

# Client Co-Delivery & Zero-Lock-In Enablement (`client-codelivery-enablement`)

Deliver transparent **co-delivery governance** alongside client engineering and marketing teams—combining paired sprint execution, rigorous **engineering handoff rubrics**, **editorial enablement**, and verified **zero-lock-in knowledge transfer**.

## When to Use

- Establishing shared RACI matrices, joint Git/PR review SLAs, and Architecture Decision Records (ADRs) for blended agency-client pods.
- Preparing engineering handoff rubrics covering local dev parity, CI/CD ownership, secret-vault access, and incident-on-call shadowing.
- Running editorial and marketer enablement workshops for Sitecore XM Cloud/Pages, Optimizely Visual Builder, or Umbraco Bellissima workflows.
- Auditing an engagement prior to phase transition or full client graduation to confirm zero vendor lock-in.

## 4-Stage Co-Delivery & Graduation Workflow

1. **Collaborative Co-Delivery Governance**
   - Define an explicit **Shared RACI** across architecture, feature PR reviews (`<= 1 business day` SLA), release sign-off, and Sev-1/Sev-2 triage.
   - Maintain lightweight **ADRs** (`docs/adr/*.md`) inside the client repository so every integration boundary, caching rule, and schema choice has recorded rationale.
2. **Client Engineering Handoff Rubric**
   - Verify client developers can clone, build, test, and run `atomic-dx` / DXP local stacks cleanly from clean machines without undocumented tribal steps.
   - Transfer primary ownership of CI/CD pipelines, Azure Key Vault / environment secret scopes, OpenTelemetry dashboards, and runbook drills via at least two shadowed release cycles and two shadowed incident game-days.
3. **Editorial & Marketer Enablement**
   - Deliver role-based hands-on workshops covering Atomic Design component composition, preview/publish workflows, Coveo merchandising overrides, and WCAG/GEO content checklists.
   - Provide recorded 5-minute task walkthroughs and self-service troubleshooting guides tailored to the client's actual content types.
4. **Zero-Lock-In Knowledge Transfer Gate**
   - Confirm zero proprietary closed-source agency wrappers, encrypted build scripts, or agency-only SaaS dependencies remain in the delivery path.
   - Run the handoff readiness verifier before signing off graduation:
     `node ./plugins/cross-cutting/dxc-managed-ops/skills/client-codelivery-enablement/scripts/check-handoff-readiness.mjs --sample`

## AX Self-Correction & Failure Recovery

- **`CODELIVERY_RACI_UNDEFINED`**: Shared repo or sprint workflow lacks a documented RACI or ADR log. Commit `RACI.md` and `docs/adr/` baseline records before joint sprint kickoff.
- **`HANDOFF_SHADOWING_INCOMPLETE`**: Client engineers have not shadowed CI/CD releases or incident game-days. Complete >=2 shadowed releases and verify secret-vault/dashboard RBAC parity.
- **`VENDOR_LOCKIN_DEPENDENCY`**: Delivery depends on agency-hosted private packages or undocumented manual scripts. Replace with standard open packages and portable repo automation.

## Guardrails

- Keep all handoff artifacts, runbooks, and IaC inside the client's own Git organization with standard open tooling.
- Require explicit client engineering and editorial lead sign-off before transitioning off active co-delivery support.
