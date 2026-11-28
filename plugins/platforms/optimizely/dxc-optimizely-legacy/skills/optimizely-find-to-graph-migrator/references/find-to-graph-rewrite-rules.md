# EPiServer.Find -> Optimizely Graph Rewrite Rules

| Legacy `EPiServer.Find` Pattern | Roslyn / Code Signal | Target Optimizely Graph Replacement |
| :--- | :--- | :--- |
| `<PackageReference Include="EPiServer.Find" />` | `.csproj` / `Directory.Packages.props` | `<PackageReference Include="Optimizely.Graph.Client" />` |
| `SearchClient.Instance.Search<T>()` | `IClient` / `SearchClient` invocation | Typed `GraphClient.QueryAsync<T>(graphqlDoc)` |
| `.For(q).InField(x => x.Title)` | Find fluent query chain | GraphQL `where: { Title: { match: $q } }` |
| `.TermsFacetFor(x => x.Tags)` | Find facet projection | GraphQL `facets { Tags { name count } }` |
| `.UnifiedSearchFor(q)` | Find unified search | GraphQL `_Content` / `IContent` union query |
| `Client.Conventions.ForInstancesOf<T>()` | Find indexing convention | Optimizely Graph schema attributes / sync conventions |
| `BinaryFormatter` / `[Obsolete]` APIs | `System.Runtime.Serialization.Formatters.Binary` | `System.Text.Json` + CMS 13 replacement types |

## Roslyn Analyzer Guardrails
- Treat `EPiServer.Find.*` imports as migration errors in target-state branches.
- Pair each discovered `findUsages` entry with a concrete GraphQL fragment and facet mapping before deleting `EPiServer.Find`.
