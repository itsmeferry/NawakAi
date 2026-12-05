# Color & Theme Specification

**Status:** AURORA SIGNATURE DIRECTION APPROVED (ADR-001); PAIR CONTRAST VERIFIED, RUNTIME TOKEN FREEZE PENDING  
**Owner-approved direction:** Launcher-led Aurora Signature brand palette + Android Dynamic Color as an optional system mode.

## Brand source of truth

The supplied `NawakAi-Launcher-W.zip` was inspected directly. Its preview sheet labels **#01 Aurora Signature (Default)** and prints these exact values:

| Launcher role | HEX | Use in NawakAi |
|---|---|---|
| Default icon background | `#181622` | Brand dark canvas / dark theme anchor |
| Default icon accent | `#F472B6` | Signature pink accent, highlights, selected details |
| Aurora Pearl Light background | `#FAF5FF` | Light canvas and soft surface reference |
| Aurora Pearl Light accent | `#EC4899` | Stronger pink action accent |

The master foreground artwork also visibly contains pearl, rose, violet, and cyan tones. Those are supporting artwork colors; the preview sheet's printed BG/accent values above remain the exact documented source values. Launcher artwork must remain untouched.

## Brand palette roles

- **Aurora Ink:** `#181622` — deep brand canvas and dark-theme anchor.
- **Aurora Pink:** `#F472B6` — signature accent; use for decorative emphasis and selected details where contrast permits.
- **Aurora Pearl:** `#FAF5FF` — light canvas and soft containers.
- **Aurora Rose:** `#EC4899` — brighter action accent; pair with a contrast-safe foreground.
- **Aurora Violet / Sky:** supporting gradient tones sampled from supplied master foreground artwork; they do not replace the four exact launcher reference values above.

## Theme modes

| Mode | Behavior |
|---|---|
| System | Follow platform/browser color preference |
| Light | Force light Aurora semantic scheme |
| Dark | Force dark Aurora semantic scheme |
| Dynamic | On supported Android, use system Dynamic Color when enabled; otherwise use Aurora fallback |

Web must not pretend to derive colors from wallpaper. It uses the same deterministic Aurora brand family and user theme preference.

## Semantic token contract

Components consume semantic tokens, never hard-coded palette values.

| Role | Purpose |
|---|---|
| primary / on-primary | Main action and readable foreground |
| primary-container / on-primary-container | Soft primary emphasis |
| secondary / tertiary | Supporting violet and sky emphasis |
| error | Destructive/error feedback |
| background / on-background | App canvas and readable content |
| surface / on-surface | Default content surface and text |
| surface-container-lowest / low / default / high / highest | Progressive surface hierarchy |
| on-surface-variant | Secondary content |
| outline / outline-variant | Borders and separators |
| inverse-surface / inverse-on-surface | Inverse transient surfaces |
| scrim | Modal backdrop |

## Light and dark theme

Light theme uses Aurora Pearl and cool pearl-lilac surfaces. Dark theme is anchored to Aurora Ink `#181622`, with progressively lighter plum-charcoal containers. Aurora Pink remains the recognizable accent, but text and controls must use contrast-safe semantic foregrounds. Do not place white text directly on pale pink.

Use layered tonal surfaces rather than a single flat background. Chat bubbles, composer, navigation, dialogs, and sheets must remain distinguishable without excessive shadows.

## Contrast and accessibility

- Check actual rendered foreground/background pairs; do not assume brand accent is suitable for body text or filled-button backgrounds.
- Do not communicate state by color alone.
- Provide icon/text labels for success, warning, and error.
- Maintain visible focus and selected states.
- Validate disabled controls remain distinguishable without appearing active.
- Run WCAG contrast calculations for normal text, large text, icons, and focus indicators before freezing tokens.

## Initial contrast audit disposition — 2026-12-04

The semantic text-role pairs defined in `design-tokens.proposal.json` were calculated in both Light and Dark modes. All 10 checked pairs per mode meet the WCAG AA 4.5:1 normal-text target. The exact ratios and limitations are recorded in `../reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md`.

Important restrictions from the calculation:
- Aurora Pink `#F472B6` on Pearl `#FAF5FF` is 2.47:1; use as decoration only, not text or essential control boundary.
- Aurora Rose `#EC4899` on white is 3.53:1; not suitable for normal text.
- OutlineVariant pairs are low contrast and must remain decorative separators; use Outline or another verified treatment for meaningful boundaries.
- Contrast calculations do not replace rendered-state, transparency, browser, or device testing.

## Acceptance criteria

- All feature components reference semantic tokens.
- Light and dark roles are paired.
- Exact launcher source colors are recorded and traceable.
- Android Dynamic Color has a deterministic Aurora fallback.
- Web theme behavior is explicit and honest about platform capabilities.
- No low-contrast translucent text treatment is accepted.
- Dark-mode `primary` (`#F9A8D4`) must pair with `on-primary` (`#48132F`, 8.21:1), never `#FFFFFF` (1.97:1).
- Historical border note: early `responsive-validation-003` used `1.33:1` (`#E6DCE9` on `#FFFFFF`, sometimes misquoted as `33.1:1`), later corrected to `#85768D` (`3.93:1`) and `#978A9E` (`5.23:1`).
