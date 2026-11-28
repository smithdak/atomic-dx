# Optimizely 2026 Modern Stack Matrix

| Capability | Optimizely CMS 13 (PaaS) | Optimizely SaaS CMS |
| :--- | :--- | :--- |
| Target Framework | `.NET 10` (`net10.0`) | Managed SaaS (Headless / CMA) |
| Authoring Canvas | Visual Builder + MVC/Headless | Visual Builder (Default) |
| Search & Delivery | Optimizely Graph (`Optimizely.Graph.Client`) | Optimizely Graph (Native Sync) |
| Identity Provider | Opti ID (OIDC) | Opti ID (Built-in) |
| Content Modeling | Code-first C# + Visual Builder Attributes | CMA REST API / `opti-saas-cms` MCP |
| Forbidden Legacy APIs | `EPiServer.Find`, `BinaryFormatter` | `EPiServer.Find`, direct SQL |

## Visual Builder Modeling Checklist
- Define Experience types (`[ContentType]`, `ExperienceData`) with constrained allowed section/element types.
- Use `DisplaySettings` styles on Elements/Sections instead of ad-hoc CSS string properties.
- Map every Visual Builder Element to a strongly typed Optimizely Graph GraphQL fragment.
- Separate `OPTIMIZELY_GRAPH_SINGLE_KEY` (public read) from `OPTIMIZELY_GRAPH_SECRET` (HMAC write/sync).

## Official MCP Endpoints
- `opti-saas-cms`: `https://cms.mcp.opal.optimizely.com/mcp` (`http` transport) — schema inspection, content-type sync, Graph query testing.
- `opti-experimentation`: `https://experimentation.mcp.opal.optimizely.com/mcp` (`http` transport) — feature flag and A/B test orchestration.
