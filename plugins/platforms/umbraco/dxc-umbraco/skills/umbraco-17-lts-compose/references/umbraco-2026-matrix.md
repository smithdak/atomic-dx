# Umbraco 2026 Modern Platform Matrix

| Platform / Component | Version | .NET TFM | Support / Lifecycle | Key Architectural Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Umbraco 17 LTS** | `17.x` | `net10.0` | LTS through **Nov 2028** | Primary enterprise baseline; Bellissima Lit backoffice, UTC date/time core, Content Delivery API v2. |
| **Umbraco 18 STS** | `18.x` | `net10.0` | STS (Standard Term) | Early-access platform features ahead of next LTS; keep Bellissima & Management API contracts aligned. |
| **Bellissima Backoffice** | `17+` | N/A (TS/Lit) | Active | `umbraco-package.json` + Lit Web Components (`UmbLitElement`) + `@umbraco-cms/backoffice/*`. Zero AngularJS. |
| **Umbraco Compose** | SaaS | Cloud / API | Active | Ingestion API (REST push for PIM/ERP/DAM) + unified GraphQL query layer + environment collections. |
| **Umbraco Commerce** | `17.3+ / 18.1+` | `net10.0` | Active | Store-scoped authorization, multi-currency exchange mapping, `Umbraco.Commerce.Testing` harness. |
| **@umbraco-cms/mcp-hosted** | Latest | Node / MCP | Active | Hosted Management API MCP server; pair with `UMBRACO_CLIENT_SECRET` under human approval gates. |

## Load Balancing Checklist (Umbraco 17+)

- **SchedulingPublisher**: Single backoffice instance (`Umbraco:CMS:Global:MainDomLock = SqlMainDomLock`, `ServerRole = SchedulingPublisher`).
- **Subscriber**: Horizontally scaled front-end delivery nodes (`ServerRole = Subscriber`, read-only backoffice disabled).
- **Distributed Cache**: SQL Server / Azure SQL `DatabaseServerMessenger` with short instructions poll interval (`5s`).
- **UTC Enforcement**: Configure `Umbraco:CMS:Runtime:UtcDates = true` and use `DateTimeOffset.UtcNow` in custom notifications and Delivery API filters.

## uSync / Deploy CI Gate

- Commit `uSync/v17` or `deploy-export` schema files in Git.
- Production `appsettings.Production.json`: disable `uSync:Settings:ExportOnSave`, enable `ImportAtStartup` only during controlled release windows or run via Umbraco Deploy schema extraction.
