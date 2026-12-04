# Motion Tokens — Proposal

**Status:** PROPOSED — Phase 01  
**Principle:** Motion is functional feedback, not decoration.

## 1. Motion intent tokens

| Token | Proposed duration | Intent |
|---|---:|---|
| motion-instant | 0ms | Immediate state update |
| motion-short | 120ms | Press/focus/selection feedback |
| motion-standard | 220ms | Common component transition |
| motion-emphasized | 320ms | Sheet, drawer, and larger spatial transition |
| motion-expressive | 420ms | Rare hero or expressive transition |

Durations are starting values and must be tested on physical devices. They are not a requirement to animate every state.

## 2. Easing and spring

- Use standard deceleration for entering content.
- Use standard acceleration for exiting content.
- Use a controlled spring for draggable or spatially continuous interactions.
- Avoid overshoot on text, error, or critical confirmation states.
- Spring stiffness/damping values are implementation-specific and remain unfrozen until interaction prototyping.

## 3. Interaction mapping

| Interaction | Motion guidance |
|---|---|
| Button press | Immediate subtle state feedback |
| Chip selection | Short color/shape transition |
| Expand/collapse | Standard height/opacity transition |
| Bottom sheet | Emphasized, interruptible drag-aware transition |
| Navigation | Standard or emphasized based on distance |
| Streaming indicator | Subtle, non-distracting |
| Toast/snackbar | Short enter/exit; no layout jump |

## 4. Reduced motion

When reduced motion is requested:
- Remove non-essential parallax and large spatial transitions.
- Replace spring travel with short opacity/state changes.
- Keep status changes perceivable.
- Never hide essential content behind an animation.

## 5. Performance

Prefer transform and opacity. Avoid animating expensive blur, large shadows, or large layout regions. Ensure scrolling and text entry remain responsive.

## 6. Approval boundary

Values are proposed for review. Final motion tokens require prototype and device validation.
