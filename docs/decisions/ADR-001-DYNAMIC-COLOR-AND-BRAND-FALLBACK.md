# ADR-001 — Dynamic Color and Brand Fallback

**Status:** ACCEPTED  
**Decision owner:** NawakAi Owner  
**Decision date:** 2026-12-04  
**Phase:** 01 — Design System & UI Foundation

## Context

NawakAi targets Android and Web PWA. The product needs an adaptive Android theme while maintaining recognizable brand styling and predictable rendering on platforms that do not expose wallpaper-derived color schemes.

## Decision

1. Android uses system Dynamic Color as the primary theme source when the platform and runtime support it and the user has enabled it.
2. NawakAi fallback palette direction is Indigo Blue + Soft Violet.
3. Surface direction is Cool Neutral.
4. Web supports System, Light, and Dark theme modes using the NawakAi semantic fallback palette. It must not claim access to Android wallpaper-derived colors.
5. Components consume semantic color roles rather than hard-coded palette literals.

## Owner approval record

The Owner explicitly selected:
- Palette A — Indigo Blue + Soft Violet.
- Cool Neutral surface.
- No additional notes.

## Consequences

- Dynamic schemes and fallback schemes must share the same semantic token contract.
- Contrast must be validated against actual component compositions, not only isolated color pairs.
- Dynamic Color must not be silently replaced with the fallback palette on supported Android devices.
- Web behavior remains deterministic and platform-honest.

## Follow-up

Complete component-level contrast and visual audit before freezing all color tokens.
