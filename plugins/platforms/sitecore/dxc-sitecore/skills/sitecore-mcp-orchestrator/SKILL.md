---
name: sitecore-mcp-orchestrator
description: "Safe Sitecore Developer MCP (sc-developer OAuth) and Marketer MCP (sc-marketer) orchestration: add_component_on_page, move_component_on_page, referrer checks before deletion, and personalization variants."
---

# Sitecore MCP Orchestrator (`sitecore-mcp-orchestrator`)

Execute safe, auditable workflows across **Sitecore Developer MCP** (`sc-developer`, OAuth) and **Sitecore Marketer MCP** (`sc-marketer`) for SitecoreAI and XM Cloud environments.

## When to Use

- Inspecting SitecoreAI templates, serialization, or Experience Edge schemas via `sc-developer`.
- Composing or rearranging page layouts with `sc-marketer` tools (`add_component_on_page`, `move_component_on_page`).
- Creating or updating personalization variants, or safely deleting/unpublishing content items.

## Safe MCP Orchestration Workflow

1. **Validate the Orchestration Plan First**:
   - Run `node plugins/platforms/sitecore/dxc-sitecore/skills/sitecore-mcp-orchestrator/scripts/validate-mcp-plan.mjs --self-test` (or pass `--plan <plan.json>`) before executing multi-step page or content mutations.
2. **Developer MCP (`sc-developer`, OAuth)**:
   - Authenticate interactively via OAuth against `https://edge-platform.sitecorecloud.io/mcp/developer` (`transport: "http"`).
   - Use `sc-developer` for read-mostly schema discovery, template field inspection, and GraphQL query verification; keep `SITECORE_EDGE_CONTEXT_ID` out of prompt logs.
3. **Marketer MCP (`sc-marketer`) Page Composition**:
   - When calling `add_component_on_page`, always supply explicit `siteName`, `pageId`, `placeholder`, and `componentId` (plus `datasourceId` when data-bound).
   - When calling `move_component_on_page`, specify `pageId`, `instanceId`, `targetPlaceholder`, and `position` deterministically to avoid layout drift.
   - For personalization variants, always bind an explicit `variantId` and `audienceRule` rather than mutating the default fallback variant.
4. **Mandatory Referrer Check Before Deletion**:
   - **Never** delete or unpublish a datasource, media item, or page via `sc-marketer` or `sc-developer` without first running a referrer/link check (`check_referrers` / `get_item_referrers`) and reviewing every referencing page or variant.
   - Require explicit human approval when referrers exist or when changes target production Experience Edge.

## Guardrails

- Never batch-delete items when `referrerCount > 0` without explicit operator confirmation and migration of broken datasource links.
- Never embed OAuth bearer tokens or `SITECORE_EDGE_CONTEXT_ID` inside serialized plan artifacts.
