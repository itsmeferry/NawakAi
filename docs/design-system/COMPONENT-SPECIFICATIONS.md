# NawakAi — Component Specifications

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending  
**Purpose:** Shared component behavior contracts for Web PWA and Android.

## 1. Component specification rules

Every reusable component must define:
- Anatomy and content slots.
- Variants and size options.
- Semantic color, shape, and spacing tokens.
- Interaction states.
- Responsive behavior.
- Keyboard, touch, and assistive-technology behavior.
- Loading, empty, error, and disabled behavior where relevant.

## 2. Buttons

### Variants
- Filled: primary action.
- Tonal: important secondary action.
- Outlined: lower-emphasis action.
- Text: low-emphasis action.
- Icon: compact standalone action with accessible label.

### States
Rest, hover (Web), focus-visible, pressed, disabled, loading.

### Rules
- One dominant primary action per local decision area.
- Loading state prevents duplicate submission and preserves button dimensions.
- Icon-only buttons require an accessible name.
- Touch target must remain comfortably tappable even when the visual icon is smaller.

## 3. Text fields

### Anatomy
Label, input area, optional leading/trailing icon, supporting text, error message.

### States
Empty, populated, focused, disabled, read-only, invalid.

### Rules
- Label must not rely solely on placeholder text.
- Error copy explains the issue and, where possible, how to fix it.
- Preserve user input after recoverable errors.
- Support keyboard navigation and appropriate mobile keyboard types.

## 4. Chat composer foundation

### Anatomy
Composer container, multiline text input, optional attachment/action slot, send action, optional future voice slot.

### States
Empty, typing, multiline, focused, disabled, sending, failed, attachment-selected (future-ready).

### Rules
- Composer expands vertically within a defined maximum before internal scrolling.
- Send action is visually clear and has disabled/loading states.
- Keyboard-open layout must preserve access to the latest message and send action.
- Attachment and voice controls may be represented as future-ready affordances only; they are not functional deliverables in Phase 01.

## 5. Cards and list rows

Cards group related information; list rows support scanning and navigation. Avoid nesting cards inside cards without a clear hierarchy. Interactive rows require pressed, focus, and selected states. Use surface-container roles and semantic dividers.

## 6. Chips and segmented controls

Use chips for compact filters, status, or removable selections. Use segmented controls for a small mutually exclusive choice set. Provide clear selected state through container, label, and/or indicator—not color alone.

## 7. Navigation

### Compact
Bottom navigation only for a small number of top-level destinations. A drawer or modal sheet may expose secondary destinations.

### Medium
Navigation rail or adaptive drawer depending on available width and information architecture.

### Expanded
Persistent navigation region with a constrained primary content area.

Navigation must expose the current destination semantically and visually. Do not use bottom navigation for transient actions.

## 8. Dialogs, menus, and bottom sheets

- Dialog: focused decision or confirmation.
- Menu: short contextual action list.
- Bottom sheet: contextual or multi-option content on compact screens.
- Expanded layouts may use side panels or dialogs when they preserve task context better.

Sheets require drag handle where appropriate, title, dismissal affordance, safe-area handling, focus management, and keyboard behavior. Do not make swipe dismissal the only exit.

## 9. Feedback components

Snackbar: brief, non-blocking status with optional undo/action.  
Banner: persistent information or warning.  
Progress: determinate only when progress is known; otherwise indeterminate.  
Skeleton: approximate content structure without misleading users into believing data is loaded.

## 10. Message content components

Message surfaces must support:
- User and assistant attribution.
- Markdown-like rich text, lists, links, tables, and code.
- Streaming state.
- Copy/action affordances.
- Error and retry state.
- Long response readability.
- Selection and text accessibility.

Do not define actual Gemini or Skills behavior in this phase.

## 11. Empty, error, and offline states

Every state must explain what happened in plain language and provide a useful next action where possible. Offline state must not imply that cloud synchronization or AI generation is working when it is not.

## 12. Cross-platform contract

Share semantic tokens, component anatomy, and interaction intent. Adapt platform details:
- Android: system insets, touch, haptics, predictive back, IME.
- Web: keyboard, focus-visible, hover, pointer, browser viewport and safe areas.

## 13. Phase 01 boundary

These are design contracts only. No production chat, authentication, data persistence, Gemini request, attachment processing, or skill execution is authorized by this specification.


## 14. Batch review — component acceptance contract

**Review state:** SPECIFICATION REVIEWED; visual and interaction prototype validation pending.

### Shared component state matrix
Every interactive component must define and visually verify, where applicable: default, hover (Web), focus-visible, pressed, selected, disabled, loading, error, and expanded/collapsed. State changes must be communicated by more than color alone.

### Priority components for first visual composition
1. **App shell:** compact top bar, navigation, content region, and safe-area handling.
2. **Conversation message:** attribution, readable content width, links, lists, code, streaming, and message actions.
3. **Composer:** multiline input, send action, disabled/sending/failed states, keyboard-open behavior, and bounded expansion.
4. **Primary controls:** filled/tonal/outlined/text/icon buttons, text field, chips, and segmented control.
5. **Surfaces:** card, list row, menu, dialog, bottom sheet, snackbar, banner, skeleton, empty/error/offline states.

### Interaction and content rules
- Keyboard users can reach every Web action and see a persistent focus indicator.
- Enter/submit behavior must be explicit; multiline text entry must not accidentally submit on every newline.
- Sending/loading prevents duplicate submission without clearing user-entered content prematurely.
- Errors preserve recoverable input and provide a clear next action.
- Modal surfaces manage focus, support dismissal through a visible control, and return focus to the invoking control.
- Bottom navigation is reserved for top-level destinations; transient actions belong in contextual controls.
- Placeholder text is never the sole accessible label for an input.

### Phase boundary
The component inventory and contracts are design deliverables only. This review does not authorize real authentication, network calls, message persistence, Gemini integration, attachment processing, or skill execution.
