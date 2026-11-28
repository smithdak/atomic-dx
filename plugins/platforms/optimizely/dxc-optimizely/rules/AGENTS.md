# Optimizely Modern Engineering Rules (`dxc-optimizely`)

- **Target Runtime**: All custom PaaS/Commerce code MUST target `.NET 10` (`net10.0`). Never introduce `net48` or `net8.0` targets in modern Optimizely workspaces.
- **CMS Authoring & Querying**: Use Optimizely CMS 13 or Optimizely SaaS CMS with **Visual Builder** as the default experience authoring model. Use **Optimizely Graph** (`Optimizely.Graph.Client`, GraphQL) for search/delivery and **Opti ID** for authentication.
- **Zero Legacy Bleed**: NEVER introduce `EPiServer.Find`, `BinaryFormatter`, `Newtonsoft.Json` in commerce order/cart serialization, or legacy CMS 11/12 APIs. If legacy packages are present, switch to `dxc-optimizely-legacy`.
- **Commerce & PCI Hygiene**: In Commerce Connect 15, implement `IPaymentProcessor` and `IShipmentProcessor` with `System.Text.Json` and tokenized PSP references. Never store raw payment card numbers (PANs) or CVV fields.
- **Configured Commerce**: Use `.NET 10` LTS (supported through 2029), Spire storefront with `pnpm`, Elasticsearch as fallback search, and tokenized BNPL integrations (Klarna, Affirm, Afterpay).
- **MCP & Human Approval**: Prefer official `opti-saas-cms` and `opti-experimentation` MCP servers over scraping. Mutating CMS/experimentation actions or secret-backed egress require explicit human approval.
