---
name: optimizely-find-to-graph-migrator
description: Deterministic Roslyn, csproj, and C# analyzer scanning EPiServer.Find usages, [Obsolete] API breaks, and BinaryFormatter patterns, mapping rewrites to Optimizely Graph.
---

# EPiServer.Find to Optimizely Graph Migrator

Run deterministic `.csproj` and C# / Roslyn pattern audits to inventory `EPiServer.Find` search usages, `[Obsolete]` Optimizely API breaks, and `BinaryFormatter` serialization blockers, producing an actionable rewrite plan to **Optimizely Graph**.

## When to Apply
- Auditing a legacy Optimizely CMS 11/12 codebase before removing `EPiServer.Find`.
- Translating `SearchClient.Instance`, `IClient`, `GetContentResult()`, `TermsFacetFor()`, and `UnifiedSearchFor()` queries into typed Optimizely Graph GraphQL queries.
- Identifying `[Obsolete]` CMS 12 APIs and `BinaryFormatter` occurrences that block `.NET 10` compilation.

## Audit & Rewrite Mapping Rules
1. **Package Replacement**: Remove `EPiServer.Find` and `EPiServer.Find.Cms` from `.csproj` and install `Optimizely.Graph.Client` (plus `Optimizely.Graph.Cms` / sync connectors).
2. **Search Query Rewrites**:
   - `IClient.Search<T>()` / `SearchClient.Instance.Search<T>()` -> typed GraphQL query against `cg.optimizely.com/content/v2`.
   - `.For(query).InFields(...)` -> GraphQL `where: { _fulltext: { match: $q } }` or boosted field predicates.
   - `.TermsFacetFor(x => x.Category)` / `.HistogramFacetFor(...)` -> GraphQL `facets: { Category: { limit: 20 } }`.
   - `.GetContentResult()` / `.UnifiedSearchFor()` -> GraphQL cursor pagination (`cursor`, `limit`, `total`, `items`).
3. **Indexing & Obsolete Remediation**:
   - Replace `ContentIndexer.Instance` custom conventions (`Client.Conventions.ForInstancesOf<T>()`) with Graph property indexing attributes and `IContentEvents` webhook sync.
   - Flag `[Obsolete]` CMS 12 APIs and `BinaryFormatter` calls for replacement with `System.Text.Json`.

## Verification Workflow
Execute the deterministic analyzer against the legacy fixture:

```bash
node plugins/platforms/optimizely/dxc-optimizely-legacy/skills/optimizely-find-to-graph-migrator/scripts/audit-find-to-graph.mjs --fixture benchmarks/fixtures/optimizely-cms12-find
```

Inspect `references/find-to-graph-rewrite-rules.md` for Roslyn diagnostic targets and complete C#-to-GraphQL rewrite templates.
