# Spacing, Shape & Elevation — Token Proposal

**Status:** PROPOSED — Phase 01  
**Base rhythm:** 4dp on Android / 4px on Web  
**Approval:** Token values require visual review.

## 1. Spacing scale

Use multiples of a 4-unit base rhythm. Values below are proposed design tokens, not arbitrary per-screen values.

| Token | Android | Web | Intended use |
|---|---:|---:|---|
| space-0 | 0dp | 0px | Reset |
| space-1 | 4dp | 4px | Tight inline gap |
| space-2 | 8dp | 8px | Icon-label gap |
| space-3 | 12dp | 12px | Compact component padding |
| space-4 | 16dp | 16px | Standard component padding |
| space-5 | 20dp | 20px | Group spacing |
| space-6 | 24dp | 24px | Section spacing |
| space-8 | 32dp | 32px | Large section spacing |
| space-10 | 40dp | 40px | Page composition |
| space-12 | 48dp | 48px | Major separation |
| space-16 | 64dp | 64px | Large layout separation |

Use semantic aliases such as `inset-page`, `inset-card`, `gap-control`, `gap-section`, and `gap-page` so future adjustments do not require feature-level rewrites.

## 2. Shape scale

| Token | Proposed radius | Intended use |
|---|---:|---|
| radius-xs | 6dp/px | Tiny status and compact tags |
| radius-sm | 10dp/px | Small controls |
| radius-md | 14dp/px | Inputs and standard cards |
| radius-lg | 20dp/px | Prominent cards and panels |
| radius-xl | 28dp/px | Large expressive containers |
| radius-2xl | 32dp/px | Major sheets and hero containers |
| radius-full | 999dp/px | Pills and circular controls |

Guidelines:
- Prefer consistent corner families over one-off radii.
- Do not round every nested element identically; use a clear parent-child hierarchy.
- Pill shapes are reserved for compact controls, chips, and selected actions.
- Keep touch targets independent from visible corner geometry.

## 3. Elevation and surface hierarchy

Prefer tonal elevation before shadow elevation.

| Layer | Intended use |
|---|---|
| Level 0 | Main app canvas |
| Level 1 | Standard content surface |
| Level 2 | Raised card or persistent composer |
| Level 3 | Navigation drawer, menu, floating control |
| Level 4 | Modal and transient overlay |

Shadows should be subtle, theme-aware, and used only when they improve spatial understanding. Dark mode should rely primarily on tonal surface separation rather than large dark shadows.

## 4. Frosted glass

Use translucency only for surfaces that float above content, such as a transient navigation overlay or compact floating control. Requirements:
- Opaque semantic surface fallback.
- Text and icon contrast remains valid over varied backgrounds.
- Blur radius and opacity are restrained.
- Avoid applying blur to large scrolling content regions.
- Disable or simplify expensive effects under reduced transparency/performance constraints.

## 5. Layout gutters

Proposed page gutters:
- Compact mobile: 16dp/px.
- Medium: 24dp/px.
- Expanded: 32dp/px, with content max-width constraints.

The actual chat reading column should remain narrower than the full desktop viewport.

## 6. Acceptance criteria

- Components use spacing and shape tokens.
- No unexplained one-off spacing values in shared components.
- Surface hierarchy is distinguishable in Light and Dark themes.
- Frosted surfaces have opaque fallbacks and contrast evidence.
- Token values are reviewed against actual screen compositions before final freeze.
