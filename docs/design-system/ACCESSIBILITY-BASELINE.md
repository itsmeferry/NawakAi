# Accessibility Baseline — Phase 01

**Status:** PROPOSED — Phase 01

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
