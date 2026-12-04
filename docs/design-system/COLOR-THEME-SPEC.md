# Color & Theme Specification

**Status:** PROPOSED — Phase 01  
**Owner-approved direction:** Dynamic Color first.

## Theme modes

| Mode | Behavior |
|---|---|
| System | Follow platform/browser color preference |
| Light | Force light semantic scheme |
| Dark | Force dark semantic scheme |
| Dynamic | Use Android system dynamic scheme when supported; otherwise fallback |

Dynamic mode is an Android capability when the operating system provides a dynamic color scheme. Web must not pretend to derive colors from wallpaper; it uses the product fallback palette and user theme preference.

## Semantic token contract

Components consume semantic tokens, never hard-coded palette values.

| Role | Purpose |
|---|---|
| primary | Main action and key emphasis |
| on-primary | Content placed on primary |
| primary-container | Soft primary emphasis |
| on-primary-container | Content on primary container |
| secondary / tertiary | Supporting emphasis |
| error | Destructive/error feedback |
| background | App-level canvas |
| surface | Default content surface |
| surface-container-lowest | Recessed/high-contrast nested surface |
| surface-container-low / surface-container / surface-container-high / surface-container-highest | Progressive container hierarchy |
| on-surface | Primary text/icons on surfaces |
| on-surface-variant | Secondary content |
| outline / outline-variant | Borders and separators |
| inverse-surface / inverse-on-surface | Inverse transient surfaces |
| scrim | Modal backdrop |

## Dark theme

Use layered tonal surfaces, not a single flat dark background. Ensure chat bubbles, composer, navigation, dialogs, and sheets remain distinguishable without excessive shadows. Verify contrast for text, icons, borders, focus indicators, and disabled states.

## Fallback identity

Proposed fallback: indigo-blue primary with neutral supporting surfaces. No exact HEX values are frozen in this specification. Palette values require a reviewed light/dark pairing and contrast check before approval.

## Contrast and accessibility

- Test text and interactive states against their actual rendered surfaces.
- Do not communicate state by color alone.
- Provide icon/text labels for success, warning, and error.
- Maintain visible focus and selected states.
- Validate disabled controls remain distinguishable without appearing active.

## Acceptance criteria

- All feature components reference semantic tokens.
- Light and dark roles are paired.
- Dynamic Android scheme has a deterministic fallback.
- Web theme behavior is explicit and honest about platform capabilities.
- No low-contrast translucent text treatment is accepted.
