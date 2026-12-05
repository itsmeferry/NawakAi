# ADR-001 — Dynamic Color and Brand Fallback

**Status:** ACCEPTED  
**Decision owner:** NawakAi Owner  
**Decision date:** 2026-12-04  
**Phase:** 01 — Design System & UI Foundation

## Context

NawakAi targets Android and Web PWA. The product needs an adaptive Android theme while maintaining recognizable brand styling and predictable rendering on platforms that do not expose wallpaper-derived color schemes.

## Decision

1. Android uses system Dynamic Color as the primary theme source when the platform and runtime support it and the user has enabled it.
2. The Owner-approved launcher-led fallback direction is Aurora Signature, with Android Dynamic Color available as an optional system mode.
3. Aurora Signature anchors: Aurora Ink `#181622`, Aurora Pink `#F472B6`, Aurora Pearl `#FAF5FF`, and Aurora Rose `#EC4899`.
4. Web supports System, Light, and Dark theme modes using the NawakAi semantic fallback palette. It must not claim access to Android wallpaper-derived colors.
5. Components consume semantic color roles rather than hard-coded palette literals.

## Owner approval record

The Owner explicitly selected:
- Launcher-led Aurora Signature, based on the supplied official #01 launcher artwork.
- Aurora Ink `#181622` / Aurora Pink `#F472B6` default signature; Aurora Pearl `#FAF5FF` / Aurora Rose `#EC4899` light companion.
- Android Dynamic Color remains available where supported; Web uses deterministic Aurora semantic tokens.
- No additional notes.

## Consequences

- Dynamic schemes and fallback schemes must share the same semantic token contract.
- Contrast must be validated against actual component compositions, not only isolated color pairs.
- Dynamic Color must not be silently replaced with the fallback palette on supported Android devices.
- Web behavior remains deterministic and platform-honest.

## Follow-up

The earlier Palette A / Cool Neutral selection is superseded by the later Owner-approved Aurora Signature alignment recorded in `docs/design-system/COLOR-THEME-SPEC.md` and `docs/reports/chatgpt-reviews/PHASE-01-AURORA-COLOR-ALIGNMENT-001.md`. Component-level contrast and visual audit remains required before token freeze.
