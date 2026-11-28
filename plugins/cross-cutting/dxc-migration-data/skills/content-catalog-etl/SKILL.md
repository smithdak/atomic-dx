---
name: content-catalog-etl
description: "Build idempotent, resumable ETL pipelines for CMS pages, SKUs, B2B accounts, DAM binary assets, rich-text link rewriting, and automated pre/post parity diff reports."
---

# Content, Catalog & DAM Resumable ETL

Execute zero-data-loss enterprise migrations across headless CMS trees, commerce catalogs, B2B customer hierarchies, and DAM libraries using deterministic checkpointed extract-transform-load stages.

## 5-Stage Idempotent Pipeline

1. **Deterministic Keying & Checkpoints**
   - Assign every source record a stable composite `externalKey` (`sourceSystem:entityType:sourceId`).
   - Persist batch watermarks (`cursor`, `contentHash`, `lastAttemptAt`) so interrupted 500k-item runs resume cleanly without creating duplicate CMS items or orphaned media blobs.

2. **Dependency-Ordered Extraction & Transform**
   - Load in strict topological order: `Taxonomies & PriceBooks -> DAM Assets -> Shared Atoms/Molecules -> Pages & SKUs -> B2B Accounts & Contracts`.
   - Normalize rich text into canonical portable blocks or Atomic Design field maps matching `schemas/atomic-content-model.schema.json`.

3. **DAM Asset & Internal Link Rewriting**
   - Deduplicate binary uploads via SHA-256 content hashes before transferring to target CDN/DAM.
   - Resolve every inline `/~/media/...`, `/globalassets/...`, or `/media/...` reference and internal page GUID/UDIs against the persisted `idMap` table; quarantine any unresolved link in a structured exception report.

4. **Pre/Post Parity Diff Report**
   - Compare source vs. target record counts per entity type, locale coverage, published state, and unresolved link count.
   - Block production cutover if `parityPercent < 99.9` or `unresolvedLinks > 0` for Tier-1 revenue routes.

## Deterministic Verification

Verify ETL checkpoint idempotency, link rewrite completeness, and parity diff thresholds:
```bash
node ./plugins/cross-cutting/dxc-migration-data/skills/content-catalog-etl/scripts/verify-etl-parity.mjs --sample
```
