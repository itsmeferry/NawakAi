# NawakAi Design System — Working Baseline

**Status:** WORKING BASELINE — Phase 01  
**Theme direction:** Android Dynamic Color where supported; Owner-approved Aurora Signature fallback  
**Owner decision:** Launcher-led Aurora Signature approved as fallback direction. Earlier Indigo Blue + Soft Violet / Cool Neutral direction is superseded. Detailed token freeze remains subject to component-level contrast and visual audit.

## 1. Foundations

| Foundation | Rule |
|---|---|
| Product character | Modern, calm, capable, friendly |
| Design language | Material 3 Expressive-inspired |
| Layout | Mobile-first, adaptive |
| Color | Dynamic Color on supported Android; semantic fallback elsewhere |
| Brand fallback | Aurora Signature (Ink / Pink / Pearl / Rose) |
| Surface character | Aurora Pearl / layered plum-charcoal surfaces (Aurora Signature) |
| Shape | Rounded, consistent, restrained |
| Motion | Purposeful, responsive, reduced-motion aware |
| Accessibility | Contrast, focus, scalable text, touch targets |

## 2. Color roles

Components use semantic roles rather than raw palette values:
- Primary / on-primary / primary-container / on-primary-container
- Secondary / on-secondary / secondary-container / on-secondary-container
- Tertiary / on-tertiary / tertiary-container / on-tertiary-container
- Error / on-error / error-container / on-error-container
- Background / on-background
- Surface / on-surface / surface-variant / on-surface-variant
- Surface-container-lowest, low, default, high, highest
- Outline / outline-variant
- Inverse-surface / inverse-on-surface / inverse-primary
- Scrim and shadow

### Theme behavior

**Android:** use the system Dynamic Color scheme when available and enabled. Fallback to the approved NawakAi palette otherwise. Offer System, Light, Dark, and Dynamic modes where technically supported.

**Web:** offer System, Light, and Dark. Use the approved NawakAi fallback palette. Do not claim browser wallpaper extraction.

**Approved visual direction:** Aurora Signature from the official launcher artwork, with Android Dynamic Color as an optional system mode. Exact semantic tokens are in `COLOR-THEME-SPEC.md` and `design-tokens.proposal.json`; legacy Indigo proposal is superseded and retained only for historical traceability.

## 3. Typography roles

| Token | Intended use |
|---|---|
| display-large / display-medium | Rare hero emphasis |
| headline-large / medium / small | Page and major section headings |
| title-large / medium / small | Cards, panels, dialog titles |
| body-large / medium / small | Conversation and explanatory content |
| label-large / medium / small | Buttons, chips, navigation, metadata |
| code | Monospace technical content |

Rules:
- Long AI responses prioritize comfortable line height and reading width.
- Avoid all-caps for long labels.
- Support user font scaling.
- Prefer platform system sans-serif stacks until font licensing and bundling are reviewed.
- Verify Indonesian text, emoji, and Unicode rendering.

## 4. Shape, spacing, elevation

Use semantic tokens defined in `SPACING-SHAPE-ELEVATION.md`. Maintain a 4dp/4px base rhythm. Prefer tonal surface differentiation over heavy shadows. Use restrained radii and avoid excessive nested cards.

## 5. Component foundation

Component contracts are defined in `COMPONENT-INVENTORY.md` and expanded in `COMPONENT-SPECIFICATIONS.md`. Each component documents anatomy, variants, states, responsive behavior, accessibility, and interaction behavior.

## 6. Motion and responsive foundation

See `MOTION-RESPONSIVE-FOUNDATION.md`. Motion must be purposeful and reduced-motion aware. Layouts must adapt to compact, medium, and expanded classes.

## 7. Accessibility baseline

- Keyboard access and visible focus on Web.
- Screen-reader labels for icon-only controls.
- Adequate contrast for text and controls.
- Comfortable touch targets.
- No meaning communicated by color alone.
- Reduced-motion support.
- Dynamic type / font scaling without clipping.

## 8. Open decisions

1. Exact final typography metrics and font choice.
2. Final numeric radius, spacing, elevation, and motion tokens after mockup validation.
3. Exact responsive breakpoints after composition testing.
4. Which surfaces, if any, use translucency.
5. Complete contrast audit against generated Dynamic Color schemes and fallback component states.

These remain open until review evidence is available.
