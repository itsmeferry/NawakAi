# NawakAi Fallback Palette — Proposal 01

**Status:** PROPOSED — requires Owner visual approval  
**Approved direction:** Dynamic Color first  
**Purpose:** Provide deterministic colors when system Dynamic Color is unavailable or not selected.

> These values are a design proposal, not a frozen brand decision. Android Dynamic Color remains the primary theme source when available.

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

Selected foreground/background pairs were checked for contrast during drafting:
- Light on-primary / primary: approximately 5.53:1.
- Light on-primary-container / primary-container: approximately 11.78:1.
- Light on-background / background: approximately 13.51:1.
- Light on-surface-variant / background: approximately 5.55:1.
- Dark primary / primary-container: approximately 7.76:1 for the proposed pairing.

These checks are preliminary calculations for the listed pairs only. They do not constitute a complete WCAG audit of every state, component, opacity, or overlay. Final validation must include actual UI compositions, disabled states, focus indicators, borders, and translucent surfaces.

## 5. Usage rules

- Android Dynamic Color supersedes fallback values when enabled and available.
- Web uses this fallback palette unless the user selects another supported theme.
- Components reference semantic tokens, not raw hex literals.
- Do not lower opacity on text to create hierarchy without checking resulting contrast.
- Translucent/frosted surfaces require an opaque fallback and contrast testing.

## 6. Owner review questions

1. Does the indigo-blue fallback feel appropriate for NawakAi?
2. Should the tertiary violet accent remain, or should the palette be more monochromatic?
3. Should the light background remain cool-neutral, or move toward a warmer neutral?

No value in this proposal is considered final until the Owner approves it.
