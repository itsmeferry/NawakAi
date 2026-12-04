# Component State Showcase 002

**Phase:** 01 — Design System & UI Foundation  
**Work package:** 01.5 Component foundation / 01.6 Motion and interaction  
**Status:** INTERACTIVE VISUAL PROTOTYPE CREATED — OWNER REVIEW PENDING  
**Theme:** Aurora Signature Light / Dark

## Purpose

Provide an inspectable, responsive component-state reference before production UI implementation. This is a standalone HTML prototype and does not connect to an API, account, database, or AI model.

## Included states

| Component family | States / behaviors represented |
|---|---|
| Actions | Primary, tonal, text, hover, keyboard focus, pressed, disabled, loading |
| Inputs | Empty, filled, focus, disabled, invalid/error, multiline composer |
| Selection | Selected/unselected chips, disabled chip, active navigation |
| Feedback | Info, success, warning, error |
| Loading | Progress indicator and skeleton |
| Overlay | Open/close confirmation dialog, Escape dismissal, focus return, basic Tab containment |
| Theme | Light and Dark switch |

## Accessibility notes

- Keyboard focus uses a visible 3px Violet outline with offset.
- Icon-only buttons have accessible names.
- Selection state is exposed with `aria-pressed`; active navigation uses `aria-current`.
- Invalid input uses `aria-invalid` and `aria-describedby`.
- Dialog uses dialog semantics, labelled description, initial focus, Escape close, and basic focus containment.
- Reduced-motion preference suppresses non-essential animation.
- Color is paired with labels/icons for feedback state.

## Responsive behavior

- Two-column component grid on wider viewports.
- Single-column stacking below 720px.
- Dialog width is constrained to viewport with mobile-safe outer padding.
- Verify actual phone, tablet/iPad, desktop browser rendering before sign-off.

## Known limitations

- This is not a production component library or application screen.
- Hover is browser-driven; pressed/focus can be tested with pointer and keyboard.
- Loading, progress, and skeleton are representative static states.
- Dialog focus containment is a lightweight prototype implementation, not a substitute for a production-tested accessible dialog primitive.
- No launcher image asset is embedded in this state gallery; the official launcher artwork remains governed by the separate launcher integration record.
- No Android Compose parity, APK, screen-reader certification, or real-device test is claimed.

## Review entry point

Open `index.html` in a modern browser. Test Light/Dark, chip toggles, dialog open/close, Escape, Tab navigation, disabled controls, and narrow viewport behavior.
