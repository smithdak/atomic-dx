---
name: azure-dxc-cloud-arch
description: "Design and audit Azure DXC cloud architectures using Azure Front Door WAF, Private Link origin isolation, Managed Identity, App Service and AKS autoscaling for peak order throughput, Bicep/Terraform IaC, and FinOps cost governance."
---

# Azure DXC Cloud Architecture & FinOps (`azure-dxc-cloud-arch`)

Design, harden, and verify Azure landing zones for enterprise DXPs and high-volume commerce workloads capable of sustaining thousands of orders per hour with zero static cloud credentials and disciplined FinOps guardrails.

## When to Use

- Designing Azure Front Door Premium, WAF policies, and Private Link origin isolation for Sitecore, Optimizely, Umbraco, or Next.js rendering hosts.
- Eliminating connection strings and SAS tokens in favor of Managed Identity (`DefaultAzureCredential`) and AKS Workload Identity.
- Sizing App Service autoscale profiles or AKS Horizontal Pod Autoscaler / KEDA workers for seasonal surges (3,000+ orders/hour).
- Auditing Bicep or Terraform IaC modules for zone redundancy, FinOps tagging, budget anomaly alerts, and secret-vault references.

## 5-Pillar Azure Architecture Workflow

1. **Edge & Private Link Isolation**
   - Terminate all public HTTP/S traffic at **Azure Front Door Premium** with OWASP DRS 2.1+ WAF in Prevention mode, bot protection, and custom TLS 1.3 policies.
   - Disable public network access on origin App Services, AKS ingress load balancers, Azure SQL, Redis Enterprise, and Storage Accounts; expose origins exclusively via **Azure Private Link** and private DNS zones.
2. **Identity-First Zero-Secret Binding**
   - Assign User-Assigned Managed Identities (or AKS OIDC Workload Identity) to rendering heads, CMS CM/CD roles, and ERP integration workers.
   - Fetch runtime keys (`COVEO_API_KEY`, PSP secrets, ERP certificates) from **Azure Key Vault** via RBAC (`Key Vault Secrets User`)—never store raw connection strings in App Settings or `.env` files.
3. **High-Throughput Autoscaling (Thousands of Orders/Hour)**
   - Size stateless Next.js/BFF pods or App Service P2v3/P3v3 plans with `minReplicas >= 3` across Availability Zones (`zoneRedundant: true`) and aggressive scale-out rules (`CPU >= 65%`, `HTTP Queue >= 50`, or Service Bus KEDA lag).
   - Separate synchronous checkout APIs from asynchronous ERP/order-fulfillment workers via Azure Service Bus Premium with dead-letter replay and idempotency keys.
4. **Bicep / Terraform IaC & FinOps Budgets**
   - Enforce modular Bicep (`main.bicep` + `modules/*.bicep`) or Terraform stacks parameterized by environment (`dev`, `stage`, `prod`) with zero click-ops drift.
   - Require mandatory FinOps resource tags (`clientSlug`, `environment`, `costCenter`, `owner`), consumption budget alerts (`50%`, `80%`, `100%` forecasted), and automated non-prod off-hours scale-down.
   - Consult [references/azure-data-coveo-2026.md](references/azure-data-coveo-2026.md) for SKU sizing, Bicep Private Link patterns, and FinOps baselines.
5. **Deterministic Azure Readiness Gate**
   - Run `node ./plugins/cross-cutting/dxc-cloud-data-ai/skills/azure-dxc-cloud-arch/scripts/check-azure-readiness.mjs --sample` (or `--file <topology.json>`) before infrastructure deployment.

## AX Self-Correction & Failure Recovery

- **`AZURE_PRIVATE_LINK_BYPASSED`**: Origin `publicNetworkAccess` is `Enabled` or Front Door uses a public IP backend. Disable public ingress, provision a Private Endpoint, and approve the Front Door Private Link connection.
- **`AZURE_STATIC_CREDENTIAL_DETECTED`**: IaC or app config embeds `AccountKey=`, `SharedAccessSignature`, or SQL passwords. Replace with `@Microsoft.KeyVault(...)` or Managed Identity RBAC role assignments.
- **`AUTOSCALE_MIN_REPLICA_RISK`**: Production `minReplicas < 2` or single-zone deployment detected. Raise `minReplicas >= 3` with zone redundancy to survive zonal maintenance during peak checkout traffic.
- **`FINOPS_BUDGET_UNBOUND`**: Missing `costCenter`/`clientSlug` tags or absent Azure Consumption Budget alert. Inject standardized tag module and forecasted 80%/100% action-group notifications.

## Guardrails

- Require explicit human operator approval before applying `bicep deployment` or `terraform apply` against production subscriptions (`AZURE_SUBSCRIPTION_ID`).
- Never relax WAF Prevention mode to Detection in production without a documented, time-boxed exception.
