---
name: rfp-discovery-synthesizer
description: "Synthesize enterprise RFP requirements, stakeholder discovery transcripts, and technical constraints into structured discovery briefs, capability matrices, and assumption logs."
---

# RFP & Discovery Synthesizer

Use this skill during presales and Phase-0 discovery to distill unstructured RFP documents, call transcripts, and architecture questionnaires into an actionable, traceable discovery brief.

## 1. Evidence-First Synthesis Workflow

1. **Extract Hard Requirements**: Separate mandatory compliance, security, localization, multi-brand, and SLA requirements from aspirational wish-list items.
2. **Map Business Capabilities to Workstreams**: Group functional asks into core DXP domains: Content Modeling, Experience Delivery, Commerce & Checkout, Search & Personalization, Integration Mesh (ERP/PIM/CRM), and Migration/SEO.
3. **Log Explicit Assumptions & Gaps**: Every unstated volume metric (SKU count, URL count, peak QPS, locale count, editorial roles) MUST be recorded as an explicit open discovery question rather than silently guessed.
4. **Traceability Matrix**: Link each synthesized capability back to the RFP section ID or stakeholder quote so presales architects and BA leads can audit scope boundaries.

## 2. Standard Discovery Brief Output Structure

Produce five crisp sections in every discovery brief:

| Section | Required Contents |
| --- | --- |
| Executive Context | Client industry, business drivers, target launch window, commercial model (B2B/B2C/D2C) |
| Capability Map | In-scope capabilities tagged `Must`, `Should`, `Phase-2`, plus integration endpoints |
| Non-Functional Baseline | Traffic peaks, CWV/LCP targets, WCAG 2.2 AA, PCI/GDPR/SOC2 posture, multi-region |
| Legacy Estate Signals | Current CMS/commerce versions, EOL exposure, custom extension inventory |
| Open Questions & Risks | Ranked discovery blockers with owner (Client IT, Business, DXC Architect) |

## 3. Deterministic Discovery Brief Check

Validate a structured discovery brief JSON artifact with the bundled checker:

```sh
node ./plugins/team/dxc-strategy-presales/skills/rfp-discovery-synthesizer/scripts/validate-discovery-brief.mjs
```

The script emits JSON `{ ok, requirementCount, openQuestionCount, hasNfrBaseline }` so downstream BA and architecture handoffs receive complete inputs.
