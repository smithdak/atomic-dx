---
name: dxc-story-ac-craft
description: "Craft INVEST-compliant user stories with testable Given-When-Then Gherkin acceptance criteria, Atomic content model traceability, non-functional bounds, and negative edge cases."
---

# DXC User Story & Gherkin Acceptance Criteria Craft

Use this skill when decomposing discovery briefs and Atomic Design content models into sprint-ready Jira/Azure DevOps stories that developers and QA engineers can implement and automate without ambiguity.

## 1. Story Quality & Traceability Rules

1. **INVEST Alignment**: Keep every story Independent, Negotiable, Valuable, Estimable, Small (fits inside one sprint), and Testable.
2. **Traceability Anchor**: Reference the exact entity ID from `schemas/atomic-content-model.schema.json` (for example `heroBanner` or `productTile`) or contract route so frontend, CMS, and QA align on identical field keys.
3. **Gherkin Scenarios**: Author at least two concrete `Given / When / Then` scenarios per story:
   - **Primary Functional Flow**: Editorial authoring, localization fallback, or shopper action.
   - **Negative / Edge Recovery**: Missing required field, API timeout, empty search state, or unauthorized action.
4. **Embedded NFR & Accessibility AC**: Include explicit measurable targets (WCAG 2.2 AA focus/ARIA behavior, LCP budget, and zero raw PII/PAN logging) directly inside the story's Definition of Done.

## 2. Standard Story Template

| Field | Required Content |
| --- | --- |
| Story Statement | `As a <persona>, I want <capability>, so that <measurable outcome>.` |
| Schema / Contract Ref | Atomic entity ID, field keys, and target locale rules |
| Gherkin AC | `Scenario 1` (happy path) + `Scenario 2+` (validation / fallback) |
| NFR & Analytics | WCAG 2.2 AA criteria, GA4 event name, latency/cache tag expectations |
| Out of Scope | Explicit exclusions preventing sprint scope creep |

## 3. Deterministic Story & AC Check

Validate any structured story JSON payload with the bundled story verifier:

```sh
node ./plugins/team/dxc-ba-delivery/skills/dxc-story-ac-craft/scripts/check-story-ac.mjs
```

The checker verifies INVEST metadata, Gherkin `given`/`when`/`then` completeness, schema traceability, and NFR assertions, emitting JSON `{ ok, storyId, scenarioCount, hasNfrBounds, investReady }`.
