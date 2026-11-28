# Azure 2026 Landing Zone, Lakehouse & Coveo Reference Matrix

## 1. Azure High-Throughput DXC Topology (3,000–10,000+ Orders/Hour)

| Layer | Recommended 2026 Azure Pattern | Non-Negotiable Guardrails |
| :--- | :--- | :--- |
| Edge / CDN / WAF | Azure Front Door Premium + OWASP DRS 2.1 + Rate Limit | Prevention mode; TLS 1.2/1.3; origin access locked to Private Link |
| Compute (BFF / DXP) | AKS (Zone-Redundant + KEDA) or App Service Premium v3 (`P2v3`/`P3v3`) | `minReplicas >= 3`; `zoneRedundant: true`; health probe `/api/health` |
| Identity & Secrets | User-Assigned Managed Identity + OIDC Workload Identity + Key Vault RBAC | Zero `AccountKey`, zero SQL passwords, zero static SAS tokens |
| Async Order Bus | Azure Service Bus Premium (partitioned) + Dead-Letter Replay | Idempotent message keys (`orderId + eventId`); circuit-breaker fallback |
| IaC & FinOps | Bicep / Terraform remote state + Budget Alerts (`50%`, `80%`, `100%`) | Mandatory tags: `clientSlug`, `environment`, `costCenter`, `owner` |

## 2. Databricks / Microsoft Fabric & AI Context Architecture

- **Medallion Data Flow**:
  - `Bronze` (immutable raw clickstream, ERP orders, CRM events, OCR PDFs) -> `Silver` (deduplicated, schema-enforced, PII-tokenized Customer 360) -> `Gold` (real-time CDP segments, margin features, RAG vector chunks).
- **AI Context Governance**:
  - Apply deterministic PII/PCI redaction (`SSN`, `PAN`, raw email/phone) before chunking or embedding into Azure AI Search / Databricks Vector Search.
  - Attach `tenantId`, `buyerGroup`, and `aclGroups` metadata to every vector chunk and enforce mandatory pre-filter predicates inside MCP context tools.
- **OCR / NER Document-to-ERP Thresholds**:
  - Confidence `>= 0.90` on mandatory invoice/PO fields (`vendorId`, `poNumber`, `lineItems`, `totalAmount`, `currency`) -> eligible for idempotent ERP draft/post.
  - Confidence `< 0.90` or line-sum mismatch -> route to human verification queue with highlighted bounding-box evidence.

## 3. Coveo AI Search & Headless DXP Patterns

- **Token Minting**: Server BFF exchanges `COVEO_API_KEY` (stored in Key Vault) for short-lived (`<= 3600s`) user- and BuyerGroup-scoped search tokens (`userIds`, `pipeline`, `searchHub`).
- **ML Pipeline Stack**: Enable Automatic Relevance Tuning (`ART`), Query Suggestions (`QS`), Dynamic Navigation Experience (`DNE`), and Commerce Product Recommendations / Reranking.
- **Headless SDKs**: Use `@coveo/headless` (`buildSearchEngine` / `buildCommerceEngine`) or `@coveo/atomic` web components inside Sitecore Content SDK, Optimizely SaaS/CMS 13, and Umbraco 17 Delivery API storefronts, preserving `coveo.analytics` `view`, `click`, `addToCart`, and `purchase` events.
