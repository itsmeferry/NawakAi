# Motion & Responsive Foundation

**Status:** PROPOSED — Phase 01

## Motion principles

1. Motion explains state, hierarchy, and spatial relationships.
2. Transitions should feel responsive and never delay task completion.
3. Spring motion may be used for expressive transitions where it remains controlled.
4. Reduced-motion preferences must be respected.
5. Avoid continuous decorative animation and excessive blur/compositing.
6. Loading and streaming states must not cause layout jumps.

## Motion token model

Define tokens by intent rather than assigning arbitrary durations per component:

| Token | Intent |
|---|---|
| instant | Immediate feedback |
| short | Small control state transition |
| standard | Common component transition |
| emphasized | Major panel or navigation transition |
| spring | Controlled spring-based movement |

Exact duration, easing curves, and spring constants remain open pending interaction prototypes and performance review.

## Interaction patterns

- Press feedback for touch controls.
- Clear focus-visible state for keyboard.
- Expand/collapse for panels and sheets.
- Smooth but interruptible navigation transitions.
- Streaming indicators that do not obscure response content.
- Respect platform-native back gestures and keyboard dismissal behavior.

## Responsive classes

Use content-driven breakpoints, finalized against actual layouts:

| Class | Intended environment | Layout direction |
|---|---|---|
| Compact | Small/standard phones | Single column, touch-first |
| Medium | Large phones and compact tablets | Adaptive navigation and wider content |
| Expanded | Tablets and desktop | Persistent navigation region and constrained content area |

Do not lock numeric breakpoint values until the chat, navigation, and settings compositions are tested at representative widths.

## Platform behavior

### Android
- Account for status/navigation bars and display cutouts.
- Use edge-to-edge layouts with correct system-bar contrast.
- Support predictive back behavior in navigation architecture.
- Respect IME/keyboard insets and font scaling.
- Ensure touch targets and gesture areas do not conflict.

### Web/PWA
- Support keyboard navigation and visible focus.
- Respect browser safe-area insets on mobile where applicable.
- Support reduced-motion and color-scheme preferences.
- Avoid assuming access to Android wallpaper-derived colors.
- Ensure layouts work with mouse, touch, and keyboard.

## Performance and accessibility

- Prefer transform/opacity transitions over expensive effects.
- Use blur only when performance and contrast remain acceptable.
- Do not animate large content blocks unnecessarily.
- Provide reduced-motion alternatives.
- Test at narrow widths, large text settings, and keyboard-open states.

## Acceptance criteria

- Motion behavior is documented by intent and state.
- Responsive classes are defined.
- Platform differences are explicit.
- Numeric tokens and breakpoints are validated during visual composition review.
