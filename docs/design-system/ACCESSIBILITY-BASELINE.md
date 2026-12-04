# Accessibility Baseline — Phase 01

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending

## 1. Interaction

- All Web actions must be keyboard reachable.
- Focus-visible state must be clear and not obscured.
- Touch targets must be comfortable and not depend on tiny icon bounds.
- Drag/swipe must not be the only way to complete or dismiss an action.
- Focus order follows visual and semantic reading order.

## 2. Color and contrast

- Validate text and controls against rendered backgrounds.
- Do not rely on color alone for selected, error, warning, or success states.
- Verify Dynamic Color schemes as well as the fallback palette.
- Test translucent overlays against varied underlying content.
- Disabled controls remain distinguishable without appearing interactive.

## 3. Typography and content

- Support text scaling without clipping.
- Preserve semantic heading hierarchy.
- Provide readable line length and spacing for long assistant responses.
- Provide accessible names for icon-only controls.
- Ensure code blocks and tables remain usable at narrow widths.

## 4. Motion and sensory preferences

- Respect reduced-motion settings.
- Avoid flashing, continuous decorative animation, and unnecessary movement.
- Use haptics only as supplemental feedback on supported Android devices; never as the only feedback channel.

## 5. Screen reader and semantics

- Use semantic controls and labels.
- Expose selected, expanded, disabled, and loading states programmatically.
- Announce important asynchronous state changes without excessively interrupting reading.
- Maintain logical heading and navigation landmarks on Web.

## 6. Validation

Accessibility must be checked during screen composition and implementation. This baseline is not a claim of formal WCAG or platform accessibility certification.


## 7. Batch review — accessibility acceptance contract

**Review state:** BASELINE REVIEWED; semantic text-role token contrast calculations completed in both themes; rendered-state and assistive-technology validation pending.

### Release-blocking checks for the UI foundation
- Text contrast target: at least 4.5:1 for normal text and 3:1 for large text, verified against the actual rendered semantic color pairs.
- Non-text controls, boundaries, and meaningful state indicators: target at least 3:1 against adjacent colors where the contrast criterion applies.
- All keyboard-operable Web controls have visible focus, logical order, and no keyboard trap.
- Touch targets should be at least 48dp on Android where practical; Web targets should aim for 44×44 CSS px, with spacing and exceptions documented.
- Essential content remains usable at 200% text scaling/zoom and does not rely on color, sound, haptics, or motion alone.
- Every icon-only action has an accessible name; controls expose selected, expanded, disabled, and busy states programmatically.
- Dynamic Color and the approved fallback palette are both checked in Light and Dark themes, including overlays and disabled states.
- Screen-reader announcements are useful and restrained; streaming updates must not interrupt reading on every token.

### Initial audit disposition

See `../reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md` for calculated semantic token-pair ratios and accent/border limitations. The defined text-role pairs meet the 4.5:1 normal-text target. Low-contrast outlineVariant colors are reserved for decorative separators, not meaningful interactive boundaries. Aurora Pink on Pearl is decorative only and must not be used as normal text.

### Validation evidence to record
Record tool/device, OS/browser version, theme mode, tested screen/state, observed contrast ratios, keyboard path, screen-reader result, and defect disposition. A checklist without test evidence is not a completed audit.

### Conformance boundary
This baseline uses WCAG-aligned checks as engineering targets; it is not a claim of WCAG certification or formal platform accessibility conformance.
