# Mark AI, Feature Experimentation & 2026 GEO Playbook

## Mark AI (formerly Opal) Tool Governance
- Bind read-only discovery tools (`get_content_types`, `query_graph`, `list_flags`) separately from mutating tools (`publish_experience`, `update_traffic_allocation`).
- Require human approval (`humanApprovalRequired: true`) before publishing content or modifying production flag rules.

## Feature Experimentation Lifecycle
1. **Draft**: Flag key + typed variables (`headlineVariant`, `ctaStyle`, `rankingBoost`) created via `opti-experimentation`.
2. **QA / Preview**: Override rules verified in staging without polluting production analytics.
3. **Targeted Rollout**: Gradual percentage ramp with primary + guardrail metrics monitored.
4. **Cleanup**: Winning variation promoted into Visual Builder / Optimizely Graph schema; stale flag code removed.

## 2026 GEO (Generative Engine Optimization) Checklist
- Canonical `<link rel="canonical">` and `dateModified` ISO-8601 timestamps on all rendered experiences.
- Schema.org JSON-LD (`Product`, `Offer`, `FAQPage`, `Article`) hydrated from Optimizely Graph.
- Concise, verifiable summary paragraphs and comparison tables that AI citation engines can extract cleanly.
- Zero draft/unpublished Graph tokens exposed in client-side bundles.
