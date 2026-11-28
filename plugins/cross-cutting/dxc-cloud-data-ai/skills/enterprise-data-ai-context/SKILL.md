---
name: enterprise-data-ai-context
description: "Architect Databricks and Microsoft Fabric lakehouse and CDP pipelines, Enterprise AI Context Architecture (RAG/MCP grounding, PII redaction, governance), and Document-to-ERP OCR/NER automation."
---

# Enterprise Data, AI Context & OCR/NER (`enterprise-data-ai-context`)

Build governed data lakehouse pipelines on **Databricks** and **Microsoft Fabric**, design privacy-first **Enterprise AI Context Architecture** for RAG and MCP grounding, and automate high-accuracy **Document-to-ERP OCR/NER** workflows.

## When to Use

- Designing Medallion (`Bronze -> Silver -> Gold`) lakehouse and Customer Data Platform (CDP) pipelines in Databricks Unity Catalog or Microsoft Fabric OneLake.
- Defining Enterprise AI Context Architecture: chunking contracts, vector ACL security trimming, MCP grounding boundaries, and PII/PCI masking.
- Building Document-to-ERP OCR/NER ingestion pipelines for vendor invoices, purchase orders, bills of lading, and freight manifests.
- Auditing AI data flows for tenant isolation, lineage traceability, and confidence-gated human-in-the-loop review.

## Core Data & AI Context Workflow

1. **Databricks / Microsoft Fabric Lakehouse & CDP Lineage**
   - Organize ingestion into strict Medallion layers: **Bronze** (immutable raw clickstream, CRM, ERP, and document drops), **Silver** (deduplicated Delta/Parquet tables with schema enforcement and tokenized PII), and **Gold** (curated CDP audience segments, propensity features, and search/AI indexes).
   - Enforce catalog-level RBAC via **Unity Catalog** or **Fabric OneLake Security** with column-level masking on sensitive customer attributes and audit logging enabled.
2. **Enterprise AI Context Architecture (Privacy, RAG & MCP Grounding)**
   - Never pass raw unredacted PII/PCI (`PAN`, `SSN`, tax IDs, personal emails) into embedding models or LLM prompt windows; apply deterministic regex + NER redaction in Silver before vectorization.
   - Stamp every indexed chunk with `tenantId`, `classification`, `sourceUri`, `freshnessTimestamp`, and `aclPrincipals`.
   - Enforce server-side pre-filtering inside RAG retrievers and **MCP grounding tools** so an agent only receives context authorized for the active operator or buyer group, capped by explicit token budgets.
3. **Document-to-ERP OCR/NER Automation**
   - Extract structured header and line-item entities (`vendorId`, `poNumber`, `lineItems`, `taxAmount`, `totalAmount`, `currency`) with page/bounding-box provenance.
   - Enforce deterministic confidence and math reconciliation gates:
     - Confidence `>= 0.90` AND line-item sum matches `totalAmount` within tolerance -> stage idempotent ERP payload (`idempotencyKey = sha256(docHash + vendorId + poNumber)`).
     - Confidence `< 0.90` OR math/PO mismatch -> route to **Human Review Queue** with bounding-box citations; never auto-post uncertain extractions to ERP ledgers.
4. **Deterministic Governance Verification**
   - Run `node ./plugins/cross-cutting/dxc-cloud-data-ai/skills/enterprise-data-ai-context/scripts/check-ai-context-governance.mjs --sample` (or `--file <pipeline.json>`).

## AX Self-Correction & Failure Recovery

- **`CONTEXT_PII_UNMASKED`**: Vector indexing or MCP context assembly lacks pre-embedding PII/PCI scrubbing. Enable Silver-layer masking/tokenization before chunk generation.
- **`RAG_TENANT_ACL_MISSING`**: Retrieval endpoint omits mandatory `tenantId` / `aclPrincipals` pre-filter. Inject tenant claims from authenticated session tokens before vector similarity scoring.
- **`OCR_CONFIDENCE_UNBOUNDED`**: Document-to-ERP worker auto-posts below `0.90` confidence or omits idempotency keys. Enforce `minAutoPostConfidence >= 0.90`, arithmetic reconciliation, and human review routing.

## Guardrails

- Require explicit human operator approval before deploying schema changes to production Unity Catalog/OneLake tables or enabling auto-post ERP connectors.
- Preserve immutable Bronze raw documents and extraction audit trails for financial compliance.
