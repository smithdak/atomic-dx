---
name: atomic-ui-craft
description: "Enforce anti-AI-slop semantic design tokens, intentional typography, accessible WCAG 2.2 AA checkout UX, and strict CSS/JS bundle and reduced-motion budgets."
---

# Atomic UI Craft & Accessible Checkout UX

Prevent generic template ("AI slop") interfaces by binding every Atom, Molecule, and Organism in `atomic-content-model.schema.json` to disciplined semantic design tokens, measurable accessibility invariants, and strict motion/bundle budgets.

## Anti-AI-Slop Design Token Rules

1. **Banned Visual Crutches**
   - Reject unmotivated purple-pink gradients, floating glassmorphism blobs behind body text, gratuitous card-inside-card nesting, and `animate-bounce` / `animate-pulse` on non-loading elements.
   - Require deliberate typographic hierarchy (explicit `display`, `heading`, `body`, `mono` scale tokens) and tabular numerals (`font-variant-numeric: tabular-nums`) on all prices, SKUs, and cart totals.

2. **Semantic Token Contract**
   - Components may reference semantic tokens only (`--bg-canvas`, `--bg-surface`, `--fg-primary`, `--fg-muted`, `--accent-action`, `--border-subtle`, `--focus-ring`). Never hardcode raw hex values in organism stylesheets.
   - Every foreground/background token pair must satisfy WCAG 2.2 AA contrast (`>= 4.5:1` normal text, `>= 3.0:1` large text and UI controls).

3. **Accessible Checkout & Motion Budgets**
   - Enforce visible `:focus-visible` outlines (`>= 2px` solid ring), explicit `<label>` + `aria-describedby` inline error binding, and `autocomplete` tokens (`shipping given-name`, `postal-code`, `cc-exp` only inside PSP iframes).
   - Wrap all keyframe or spring transitions in `@media (prefers-reduced-motion: no-preference)` and cap GPU-composited transitions (`<= 250ms` UI micro-interactions).
   - Keep design-system CSS <= 28 KB gzipped and icon runtime <= 12 KB.

## Deterministic Verification

Validate token compliance, contrast ratios, reduced-motion guards, and anti-slop rules:
```bash
node ./plugins/cross-cutting/dxc-composable-fe/skills/atomic-ui-craft/scripts/check-design-tokens.mjs --sample
```
