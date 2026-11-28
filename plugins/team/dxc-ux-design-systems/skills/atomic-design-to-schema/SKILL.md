---
name: atomic-design-to-schema
description: "Translate Figma design systems and Atomic Design hierarchies (atom, molecule, organism, template, page) into validated schemas/atomic-content-model.schema.json contracts."
---

# Atomic Design to Canonical Content Model Schema

Use this skill to bridge UX design systems (Figma tokens, variants, editorial slots) and downstream DXP engineering via `schemas/atomic-content-model.schema.json`. Keeping the model vendor-neutral lets Strategy, UX, BA, Sitecore, Optimizely, Umbraco, and QA share one source of truth.

## 1. Atomic Decomposition & Composition Rules

Map every UI artifact into one of five `atomicLevel` tiers with strict downward composition (`compositionRefs`):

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
3. **Accessibility & QA Hooks**: Attach `accessibility` (`wcagLevel: "AA"`, `ariaRequirements`) and `qaAcceptanceCriteria` directly on each entity so BA stories inherit testable criteria automatically.
4. **Optional `platformHints`**: Document target-specific mappings (`sitecore`, `optimizely`, `umbraco`) without locking the core schema to one CMS.

## 3. Deterministic Schema Validation

Validate any Atomic Design content model against `schemas/atomic-content-model.schema.json` using the bundled validator:

```sh
node ./plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/scripts/validate-atomic-schema.mjs
```

The script checks schema types, required properties, regex patterns, enums, and `compositionRefs` targets, emitting JSON `{ ok, valid, componentCount, errors }`.
