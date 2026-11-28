---
name: atomic-design-to-schema
description: "Translate Figma design systems and Atomic Design hierarchies (atom, molecule, organism, template, page) into validated schemas/atomic-content-model.schema.json contracts."
---

# Atomic Design to Canonical Content Model Schema

Use this skill to bridge Figma design systems (tokens, variants, editorial slots) and downstream DXP engineering via `schemas/atomic-content-model.schema.json` and the live **`atomic-dx generate`** multi-DXP codegen pipeline. Keeping the canonical model vendor-neutral lets Strategy, UX, BA, Sitecore, Optimizely, Umbraco, and QA share one verified source of truth.

## 1. Atomic Decomposition & Composition Rules

Map every Figma component and UI artifact into one of five `atomicLevel` tiers with strict downward composition (`compositionRefs`):

| Atomic Level | Responsibility | Allowed `compositionRefs` |
| --- | --- | --- |
| `atom` | Primitive field groups (CTA button, badge, media asset, price tag) | None |
| `molecule` | Reusable paired controls (search bar, product tile, form field) | `atom` |
| `organism` | Editorial & commerce sections (hero banner, mini-cart, mega-nav) | `atom`, `molecule` |
| `template` | Page layout grids & slot constraints (`12-col`, checkout shell) | `organism`, `molecule` |
| `page` | Routable content types (PDP, PLP, Campaign Landing, Checkout) | `template`, `organism` |

## 2. Field Typing, Localization & Platform Hints

1. **CamelCase Keys**: Every entity `id` must match `^[a-z][a-zA-Z0-9_-]*$` and every field `key` must match `^[a-z][a-zA-Z0-9_]*$`.
2. **Typed Editorial Controls**: Use canonical types (`text`, `richText`, `number`, `boolean`, `media`, `link`, `reference`, `contentList`, `enum`, `date`, `datetime`, `json`) with explicit `required`, `localized`, `validation`, and `uxHint` metadata.
3. **Accessibility & QA Hooks**: Attach `accessibility` (`wcagLevel: "AA"`, `ariaRequirements`) and `qaAcceptanceCriteria` directly on each entity so BA stories and Gherkin scenarios inherit testable criteria automatically.
4. **Optional `platformHints`**: Document target-specific mappings (`sitecore`, `optimizely`, `umbraco`) without locking the core schema to one CMS.

## 3. Cross-DXP Atomic Codegen Pipeline (`atomic-dx generate`)

Once the canonical JSON passes schema validation, compile it deterministically across all target DXPs and QA specifications:

```sh
node ./plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/scripts/validate-atomic-schema.mjs --file <model.json>
atomic-dx generate --model <model.json> --out <dir> --target all|sitecore|optimizely|umbraco|gherkin [--json]
```

| Target | Generated Artifacts | Modern Standards Enforced |
| --- | --- | --- |
| `sitecore` | `types/atomic-fields.ts`, `components/<PascalName>.tsx`, `serialization/atomic-model.module.json` | `@sitecore-content-sdk/nextjs` `Field<string>`, `RichTextField`, `ImageField`, `LinkField`; React Server Components + ARIA; SCS module; zero `@sitecore-jss/*`. |
| `optimizely` | `Models/<PascalName>.cs`, `Graph/<PascalName>.graphql` | `.NET 10` C# `[ContentType]` / `[Display]` / `[Required]` / `[CultureSpecific]`, `Optimizely.Cms.Core`, `System.Text.Json`, typed Graph fragments; zero `EPiServer.Find`. |
| `umbraco` | `uSync/v17/ContentTypes/<entityId>.config`, `delivery-api/types.ts`, `bellissima/<kebab-name>.element.ts` | Umbraco 17 LTS uSync XML (deterministic GUIDs, `Variations=Culture`), typed Delivery API TS interfaces, `UmbLitElement` Web Components; zero AngularJS. |
| `gherkin` | `features/<kebab-name>.feature` | Executable Gherkin scenarios synthesized from `qaAcceptanceCriteria`, `accessibility.ariaRequirements`, required fields, and `supportedLocales`. |

## 4. Deterministic Schema Validation

Validate any Atomic Design content model against `schemas/atomic-content-model.schema.json`:

```sh
node ./plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/scripts/validate-atomic-schema.mjs
```

The validator checks schema types, required properties, regex patterns, enums, and `compositionRefs` targets, emitting JSON `{ ok, valid, componentCount, errors }`.
