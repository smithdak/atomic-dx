---
name: wcag-inclusive-design
description: "Specify and verify WCAG 2.2 Level AA accessibility compliance across design systems: contrast ratios, focus not obscured, target sizes, keyboard navigation, and ARIA live regions."
---

# WCAG 2.2 AA Inclusive Design Governance

Use this skill to embed verifiable WCAG 2.2 Level AA accessibility requirements into design system specs, Figma handoff annotations, and component acceptance criteria before engineering starts.

## 1. Mandatory WCAG 2.2 AA Component Criteria

| Criterion | Threshold / Rule | Component Enforcement |
| --- | --- | --- |
| **1.4.3 / 1.4.11 Contrast** | `>= 4.5:1` normal text, `>= 3:1` large text & UI/focus indicators | Enforce paired foreground/surface design tokens; never rely on color alone |
| **2.4.11 Focus Not Obscured** | Focused element must remain visible behind sticky headers/banners | Reserve `scroll-margin-top` matching sticky nav height |
| **2.5.8 Target Size (Min)** | Interactive targets `>= 24x24` CSS px (44x44 recommended on touch) | Apply hit-area padding on icon buttons, swatches, and pagination |
| **2.1.1 / 2.1.2 Keyboard** | Full Tab/Shift-Tab/Enter/Space/Escape flow; zero focus traps | Restore focus to trigger when closing drawers, modals, or mega-menus |
| **4.1.3 Status Messages** | Cart updates, filter counts, and form errors announced politely | Bind `aria-live="polite"` regions without stealing keyboard focus |
| **3.3.7 / 3.3.8 Auth & Entry** | Avoid redundant entry; allow password-manager paste & passkeys | Autocomplete tokens + persistent form state on error |

## 2. Design-to-Engineering Handoff Annotations

Every component specification must include:
1. Landmark/heading semantics (`<header>`, `<nav>`, `<main>`, ordered `h1`–`h3`).
2. Keyboard interaction map (Arrow keys for tabs/menus, Escape to dismiss).
3. Reduced-motion fallback (`prefers-reduced-motion: reduce`) disabling parallax or auto-playing carousels.

## 3. Deterministic WCAG Matrix Verification

Run the bundled WCAG 2.2 AA baseline matrix verifier:

```sh
node ./plugins/team/dxc-ux-design-systems/skills/wcag-inclusive-design/scripts/check-wcag-matrix.mjs
```

The checker emits JSON `{ ok, wcagVersion, targetLevel, criteriaChecked, passedCount }`.
