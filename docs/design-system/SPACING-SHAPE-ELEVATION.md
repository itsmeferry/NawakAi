# Spacing, Shape & Elevation — Token Proposal

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending  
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


## 7. Batch review — layout and surface contract

**Review state:** SPECIFICATION REVIEWED; visual/device validation pending.

### Implementation contract
- Shared components consume semantic spacing aliases; page-level layout owns page gutters.
- Use the 4-unit rhythm for standard spacing. Exceptions require a documented optical or platform reason.
- Keep nested surface hierarchy restrained: canvas → content surface → raised interactive surface → transient overlay.
- Use tonal separation before shadow. Elevation must not be the only indication that a surface is interactive.
- Shape tokens are semantic families; do not independently round every child element in a card or sheet.
- Reserve full-pill geometry for chips, compact controls, and circular/icon controls.

### Responsive layout values
- Compact page gutter: 16; medium: 24; expanded: 32 (dp on Android, px on Web as initial CSS values).
- Expanded content must have a maximum readable width; conversation text must not stretch across the entire desktop viewport.
- Interactive hit areas must be larger than decorative icon bounds and must not be reduced by corner radius.

### Surface and translucency safeguards
- Every translucent/frosted surface has an opaque semantic fallback.
- Validate text, icon, focus ring, and divider contrast over both light and dark underlying content.
- Do not place long-form text on a surface whose background varies unpredictably while scrolling.
- If blur is unavailable or performance constrained, retain the same layout and hierarchy using a solid surface.

### Decision boundary
The spacing and shape system is ready for application in visual compositions. Pixel-level tuning and elevation values remain subject to screen review and device performance checks.
