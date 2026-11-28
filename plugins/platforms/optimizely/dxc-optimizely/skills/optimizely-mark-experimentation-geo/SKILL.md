---
name: optimizely-mark-experimentation-geo
description: Optimizely Mark AI (formerly Opal) agent orchestration, Feature Experimentation flags, and 2026 Generative Engine Optimization (GEO) for Graph-backed digital experiences.
---

# Optimizely Mark AI, Feature Experimentation & 2026 GEO

Orchestrate **Mark AI** (formerly Optimizely Opal) specialist agents, progressive **Feature Experimentation** rollouts, and **2026 Generative Engine Optimization (GEO)** across Optimizely CMS 13 and SaaS CMS.

## When to Apply
- Configuring **Mark AI** workflows, specialized prompt instructions, or `opti-experimentation` and `opti-saas-cms` MCP tool bindings.
- Designing **Feature Experimentation** flags, typed variation variables, event tracking, and multi-armed bandit or A/B hypotheses.
- Implementing **2026 GEO** readiness: structured JSON-LD entities, citation-grade canonical Graph fragments, and machine-readable `llms.txt` / semantic metadata.

## Mark AI & Experimentation Rules
1. **Mark AI Agent Orchestration**: Scope Mark AI (formerly Opal) specialized agents to bounded CMS/Experimentation toolsets (`opti-saas-cms`, `opti-experimentation`). Enforce human-in-the-loop approval before publishing content variations or flipping production traffic allocation.
2. **Typed Feature Flags**: Define strongly typed flag keys and variation schemas (never boolean string magic) in Optimizely Feature Experimentation. Ensure server-side/edge bucketing aligns with Optimizely Graph preview keys so cached pages never leak experiment variants across audiences.
3. **Hypothesis & Telemetry Integrity**: Pair every flag with an explicit primary conversion metric, guardrail latency/error metric, and clean `Track()` event dispatch without PII payloads.

## 2026 GEO Optimization Rules
1. **Entity-Rich JSON-LD**: Emit Schema.org `Organization`, `Product`, `FAQPage`, and `Article` JSON-LD hydrated directly from Optimizely Graph fields so AI answer engines index authoritative facts.
2. **Citation-Ready Structure**: Structure Visual Builder elements with concise claim-evidence lead blocks, explicit canonical URLs, and fresh `dateModified` metadata.
3. **Graph-Backed Discovery**: Expose structured summaries via Optimizely Graph projections and clean `llms.txt` endpoints without duplicating content or leaking draft states.

## Verification Workflow
Run the deterministic Mark AI, Experimentation, and GEO readiness check:

```bash
node plugins/platforms/optimizely/dxc-optimizely/skills/optimizely-mark-experimentation-geo/scripts/check-mark-geo.mjs --fixture benchmarks/fixtures/optimizely-cms13-graph
```

See `references/mark-ai-geo-playbook.md` for Mark AI agent guardrails, flag lifecycle stages, and GEO JSON-LD templates.
