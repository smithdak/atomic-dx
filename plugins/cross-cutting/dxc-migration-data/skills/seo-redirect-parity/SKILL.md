---
name: seo-redirect-parity
description: "Verify 100k+ URL pre/post migration SEO parity: 301 redirect map validation for loops and multi-hop chains, hreflang symmetry, canonical tags, and faceted crawl budget rules."
---

# SEO Redirect & 100k+ URL Cutover Parity

Protect organic search equity during enterprise replatforms by deterministically validating large redirect rulebooks (`100k+` URLs), international `hreflang` matrices, self-referencing canonicals, and faceted search crawl-budget controls.

## Cutover Verification Controls

1. **301 Redirect Graph Hygiene**
   - Collapse every multi-hop redirect chain (`A -> B -> C`) directly into a single-hop `301` (`A -> C`).
   - Fail builds on any circular redirect loop (`A -> B -> A`), `302` temporary status on permanent URL moves, or missing legacy revenue/top-organic URLs.
   - Normalize trailing slashes, lowercase paths, and query-parameter stripping rules before emitting edge CDN/middleware maps.

2. **Hreflang & Canonical Parity**
   - Verify reciprocal `hreflang` return links across every locale variant plus `x-default`.
   - Ensure canonical URLs resolve `200 OK` without pointing to redirected (`3xx`) or `noindex` destinations.

3. **Faceted Navigation Crawl Budgets**
   - Enforce `noindex, follow` or canonical-to-base-category rules on multi-select filter permutations (`?color=...&sort=...&page=...`) and block infinite faceted combinations in `robots.txt` / edge headers.
   - Maintain clean XML sitemap shards (`<= 50,000` URLs per shard) containing only canonical `200 OK` indexable destinations so search bots avoid wasting crawl budget on redirected or parameterized routes.

4. **Pre/Post Cutover Telemetry Checklist**
   - Snapshot top 10,000 organic landing pages and XML sitemaps prior to DNS switch; replay `HEAD` / `GET` checks against staging to verify `301` target fidelity and zero `404` or `5xx` spikes.

## Deterministic Redirect Audit

Validate a sample or `--file` redirect CSV/JSON rulebook for loops, chains, and missing 301 targets:
```bash
node ./plugins/cross-cutting/dxc-migration-data/skills/seo-redirect-parity/scripts/check-redirect-parity.mjs --sample
```
