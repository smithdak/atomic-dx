---
name: umbraco-mcp-chaining-ops
description: Building and chaining Umbraco Base MCP SDK tools with @umbraco-cms/mcp-hosted and umbraco-commerce-mcp for editorial automation, Umbraco Forms workflows, and Management API tool orchestration.
---

# Umbraco Base MCP SDK & MCP Chaining Operations

Use this skill when building custom Model Context Protocol (MCP) tools on the **Umbraco Base MCP SDK** or chaining `@umbraco-cms/mcp-hosted` with `umbraco-commerce-mcp` and **Umbraco Forms** integrations for editorial and commerce automation.

## MCP Chaining Architecture

1. **Composed Server Topology**
   - **`umbraco-hosted` (`@umbraco-cms/mcp-hosted`)**: Provides authenticated Management API access for content trees, document types, media uploads, and publish scheduling using OAuth client credentials (`UMBRACO_CLIENT_SECRET`).
   - **`umbraco-commerce` (`umbraco-commerce-mcp`)**: Exposes store-scoped Commerce operations (products, SKUs, price lists, orders, discounts, multi-currency rates) over `stdio`.
   - **Custom Umbraco Base MCP SDK Servers**: Wrap organization-specific workflows (Forms submissions, approval queues, localization handoffs) into typed tool collections without duplicating Management API auth boilerplate.

2. **Umbraco Base MCP SDK Tool Contracts**
   - Define strict Zod input/output schemas for every chained tool (`createTool`, `registerToolCollection`) and return structured JSON payloads containing entity GUIDs (`documentId`, `storeId`, `formId`) so downstream tools compose deterministically.
   - Scope tool collections by role (`editorial-read`, `editorial-publish`, `commerce-ops`, `forms-triage`) and keep destructive mutations (unpublish, refund, schema edit) gated behind `humanApprovalRequired: true`.

3. **Editorial + Commerce + Forms Chaining Pattern**
   - Step 1 (Read/Resolve): Query CMS campaign landing node via `umbraco-hosted` and verify product/price state via `umbraco-commerce`.
   - Step 2 (Validate/Dry-Run): Check form field bindings (`Umbraco.Forms`) and UTC publish windows (`DateTimeOffset`) before mutating state.
   - Step 3 (Approval-Gated Write): Present the diff summary for human confirmation, then execute chained publish + store promotion updates.

4. **Security & Token Discipline**
   - Never hardcode `UMBRACO_CLIENT_SECRET` or `UMBRACO_DELIVERY_API_KEY` in MCP configs, scripts, or tool outputs.
   - Pass environment variables from the host secret store and redact bearer tokens from all diagnostic logs.

## Deterministic Verification

Validate the MCP chaining configuration and modern Umbraco fixture readiness:

```bash
node ./scripts/verify-mcp-chain.mjs --fixture benchmarks/fixtures/umbraco-17-bellissima
```
