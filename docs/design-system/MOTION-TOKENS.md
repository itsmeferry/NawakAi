# Motion Tokens — Proposal

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending  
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


## 6. Batch review — motion acceptance contract

**Review state:** SPECIFICATION REVIEWED; prototype/device validation pending.

### Motion policy
- Motion must explain cause, state, hierarchy, or spatial continuity; decorative movement is excluded from routine UI.
- Prefer transform and opacity for transitions. Avoid animating layout-heavy regions, blur, and large shadows.
- Transitions must be interruptible where the user can drag or navigate away.
- Do not delay critical feedback or text availability for an animation.
- Use the shortest duration that communicates the change; 420ms expressive motion is exceptional, not a default.

### Reduced-motion behavior
- Honor Android system animation preferences and Web `prefers-reduced-motion`.
- Replace large travel/spring movement with immediate state change or a brief opacity transition.
- Stop non-essential looping indicators when the related operation ends; provide textual status for asynchronous operations.

### Prototype acceptance checks
- Verify button/chip feedback, expand/collapse, navigation, sheet open/close, snackbar, and streaming indicator.
- Check that motion does not cause layout jump, lost focus, scroll-position reset, or delayed keyboard interaction.
- Test on a lower-performance Android device as well as a current device.

### Decision boundary
Durations are approved as design starting points only. Spring parameters and platform-specific animation curves remain unfrozen until prototype evidence exists.
