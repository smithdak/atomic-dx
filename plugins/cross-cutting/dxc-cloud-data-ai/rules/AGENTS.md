# Cloud, Data, Coveo Search & Enterprise AI Rules

- Platform: `universal` | Generation: `modern`
- **Zero Static Cloud/Search Secrets**: Authenticate Azure services with Managed Identity (`DefaultAzureCredential` / workload identity) and mint scoped Coveo search tokens server-side. Never embed `AZURE_SUBSCRIPTION_ID` credentials, SAS strings, or `COVEO_API_KEY` in client bundles.
- **Network & Origin Isolation**: Terminate DXP traffic at Azure Front Door Premium with WAF enabled and route origin calls exclusively over Azure Private Link.
- **FinOps & Autoscaling**: Every IaC stack (Bicep/Terraform) must enforce mandatory cost tags (`clientSlug`, `environment`, `costCenter`), budget alert thresholds, and HPA/App Service autoscale bounds sized for peak order concurrency.
- **AI Context & Lakehouse Governance**: Enforce Unity Catalog / OneLake RBAC, PII/PCI masking before RAG indexing or MCP context assembly, and human review queues for low-confidence OCR/NER ERP documents.
- **Human Approval Gate**: Obtain explicit operator approval before mutating live Azure topologies, production Coveo pipelines, or ERP ingestion jobs.
