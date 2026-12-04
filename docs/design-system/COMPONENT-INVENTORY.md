# UI Component Foundation Inventory

**Status:** PROPOSED — Phase 01  
**Purpose:** Define reusable component contracts before feature implementation.

## Component contract

Every component specification must state anatomy, variants, semantic tokens, states, responsive behavior, accessibility requirements, and interaction behavior.

## Inventory

| Group | Components | Required states/notes |
|---|---|---|
| Actions | Button, icon button, text button | Rest, hover, focus, pressed, disabled, loading |
| Inputs | Text field, multiline field, chat composer | Empty, filled, focus, disabled, error, attachment/voice affordance |
| Containers | Card, surface panel, list row | Default, selected, interactive, disabled |
| Selection | Chip, filter chip, segmented control | Selected, unselected, disabled |
| Navigation | Bottom navigation, navigation rail, drawer | Active, inactive, expanded/collapsed |
| Overlays | Dialog, bottom sheet, menu, tooltip | Open/closed, dismiss, focus management |
| Organization | Tabs, section header, divider | Active tab and responsive overflow |
| Feedback | Snackbar, banner, progress, skeleton | Info, success, warning, error, loading |
| Content | Message bubble, code block, attachment preview | User/assistant, streaming, failed, retry |
| States | Empty state, error state, offline state | Clear explanation and next action |

## Layout principles

- Use semantic spacing and color tokens.
- Keep primary actions visually obvious.
- Avoid excessive nested cards.
- Use full-width touch surfaces on compact mobile where appropriate.
- Constrain reading width on desktop.
- Support keyboard and screen-reader navigation on Web.
- Respect system insets and back behavior on Android.

## Chat composer design contract

The composer should support multiline input, clear send affordance, disabled/loading states, and room for future attachment and voice entry points. Those future entry points may be represented in design exploration but must not be presented as functional in Phase 01.

## Bottom sheet contract

Specify drag handle, title/description, content region, action region, dismissal behavior, keyboard interaction, safe-area handling, and compact/expanded states. On larger screens, consider a dialog or side panel when it improves task flow.

## Acceptance criteria

- Component inventory covers all foundational patterns needed by upcoming UX phases.
- No production feature behavior is implied by a visual placeholder.
- Every interactive component has focus, disabled, and feedback states.
- Component usage is consistent across Web and Android, with documented platform adaptations.


## Phase 01 Final Audit coverage addendum — 2026-12-04

A preview-only Android Compose module has been added under `app/` as a validation harness. Its first-pass source coverage includes:

| Inventory item | Android preview representation | Evidence status |
|---|---|---|
| Bottom sheet | Material 3 ModalBottomSheet | SOURCE ADDED; build/runtime pending |
| Menu | Overflow DropdownMenu | SOURCE ADDED; build/runtime pending |
| Tabs | Material 3 TabRow | SOURCE ADDED; build/runtime pending |
| Streaming | Simulated progress/status in conversation preview | SOURCE ADDED; state-depth review pending |
| Empty state | Empty conversation state card | SOURCE ADDED; build/runtime pending |
| Error state | Simulated error + retry | SOURCE ADDED; build/runtime pending |
| Offline state | Simulated offline + retry | SOURCE ADDED; build/runtime pending |
| Attachment | Non-functional placeholder affordance | SOURCE ADDED; must remain clearly labeled |
| Message actions | Local copy/retry affordances | SOURCE ADDED; behavior and feedback review pending |

This table records source representation only. It does not assert successful compilation, visual parity, keyboard/IME validation, screen-reader semantics, or physical-device behavior. The Gemini interactive HTML review is expected at `docs/GEMINI/review/phase-01-final-review-001/index.html`.
