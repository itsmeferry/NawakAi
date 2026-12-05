# NawakAi Fallback Palette — Proposal 01

**Status:** SUPERSEDED — historical proposal only  
**Superseded direction:** Palette A (Indigo Blue + Soft Violet), Cool Neutral surface  
**Historical strategy:** Android Dynamic Color first; see current Aurora Signature specification  
**Purpose:** Deterministic fallback when system Dynamic Color is unavailable or not selected.

This proposal records the earlier Indigo Blue + Soft Violet / Cool Neutral direction. It was superseded by the later launcher-led Aurora Signature decision. Do not use these tokens as the current NawakAi fallback.

## 1. Light fallback

| Semantic role | Proposed value |
|---|---|
| primary | `#4B5FCB` |
| on-primary | `#FFFFFF` |
| primary-container | `#E1E6FF` |
| on-primary-container | `#1B2458` |
| secondary | `#58627A` |
| on-secondary | `#FFFFFF` |
| secondary-container | `#E2E6F1` |
| on-secondary-container | `#20283B` |
| tertiary | `#7656A8` |
| on-tertiary | `#FFFFFF` |
| tertiary-container | `#F0E2FF` |
| on-tertiary-container | `#291447` |
| background | `#F6F7FC` |
| on-background | `#252938` |
| surface | `#F6F7FC` |
| on-surface | `#252938` |
| surface-variant | `#E8EBF4` |
| on-surface-variant | `#5B6478` |
| outline | `#747D91` |
| outline-variant | `#C7CCDA` |
| error | `#BA1A1A` |
| on-error | `#FFFFFF` |

## 2. Dark fallback

| Semantic role | Proposed value |
|---|---|
| primary | `#B8C3FF` |
| on-primary | `#202A66` |
| primary-container | `#35458F` |
| on-primary-container | `#E1E6FF` |
| secondary | `#C0C7DD` |
| on-secondary | `#293146` |
| secondary-container | `#414A62` |
| on-secondary-container | `#E0E5F8` |
| tertiary | `#D8B9FF` |
| on-tertiary | `#40265F` |
| tertiary-container | `#593D79` |
| on-tertiary-container | `#F0E2FF` |
| background | `#171A24` |
| on-background | `#E5E7F0` |
| surface | `#171A24` |
| on-surface | `#E5E7F0` |
| surface-variant | `#414653` |
| on-surface-variant | `#C2C6D3` |
| outline | `#8C92A2` |
| outline-variant | `#414653` |
| error | `#FFB4AB` |
| on-error | `#690005` |

## 3. Surface hierarchy proposal

Light:
- surface-container-lowest: `#FFFFFF`
- surface-container-low: `#F1F2F8`
- surface-container: `#EBEDF5`
- surface-container-high: `#E5E8F1`
- surface-container-highest: `#DFE2EC`

Dark:
- surface-container-lowest: `#10131B`
- surface-container-low: `#1B1F2A`
- surface-container: `#202532`
- surface-container-high: `#292F3D`
- surface-container-highest: `#333A49`

## 4. Validation notes

Selected foreground/background pairs were checked during drafting:
- Light on-primary / primary: approximately 5.53:1.
- Light on-primary-container / primary-container: approximately 11.78:1.
- Light on-background / background: approximately 13.51:1.
- Light on-surface-variant / background: approximately 5.55:1.
- Dark primary / primary-container: approximately 7.76:1 for the proposed pairing.

These are preliminary pair checks only, not a complete WCAG audit. Actual component states, focus indicators, borders, disabled states, opacity, overlays, and Dynamic Color-generated schemes still require validation.

## 5. Usage rules

- Android Dynamic Color supersedes fallback values when enabled and available.
- Web uses this fallback palette unless the user selects another supported theme.
- Components reference semantic tokens, not raw hex literals.
- Do not lower text opacity without checking contrast.
- Translucent/frosted surfaces require an opaque fallback and contrast testing.
- Dynamic Color must be allowed to change the semantic palette without breaking component hierarchy.

## 6. Historical Owner decision (superseded)

The earlier Palette A — Indigo Blue + Soft Violet and Cool Neutral direction is retained here for traceability only. It is not the current fallback palette. See `COLOR-THEME-SPEC.md` and `ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md` for the active Aurora Signature decision.

## 7. Remaining validation

This historical proposal is not an active palette specification. The active Aurora Signature token set remains subject to:
1. Contrast validation across complete component compositions.
2. Light/dark screenshots at representative screen sizes.
3. Android Dynamic Color generated-scheme checks.
4. Review of translucent surfaces and disabled/focus states.
