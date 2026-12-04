# Typography & Iconography Specification

**Status:** PROPOSED — Phase 01

## Typography goals

NawakAi must support long assistant responses, short user messages, technical content, code snippets, metadata, and compact controls without visual fatigue.

## Type roles

| Role | Typical use | Guidance |
|---|---|---|
| Display | onboarding/hero emphasis | Rare; not used for normal chat |
| Headline | page and major section headings | Clear hierarchy |
| Title | cards, dialogs, panels | Medium emphasis |
| Body | conversation and descriptions | Prioritize reading comfort |
| Label | buttons, chips, navigation | Short, scannable |
| Supporting | timestamps and metadata | Secondary, still legible |

Each role should define size, line height, weight, and letter spacing in implementation tokens. Exact numeric values remain open pending screen composition review.

## Font strategy

- Prefer a high-quality system sans-serif stack initially.
- Verify Android and browser rendering consistency.
- Avoid bundling a font until licensing, file size, language coverage, and visual value are reviewed.
- Verify Indonesian characters, punctuation, emoji, Latin extended characters, and code typography.
- Use a monospace family for code and technical output only.

## Content typography

- Assistant messages must support headings, lists, tables, links, inline code, and code blocks.
- Long-form content should have comfortable line length and paragraph spacing.
- Preserve user-entered whitespace where semantically relevant.
- Ensure links and code are visually distinguishable without relying on color alone.

## Iconography

- Use one consistent icon family and consistent optical sizing.
- Separate navigation, action, status, and decorative icon roles.
- Icon-only controls require accessible names and tooltips where appropriate.
- Selected states must be distinguishable by more than color.
- Avoid mixing filled and outline styles without a documented rule.

## Launcher boundary

The official NawakAi launcher artwork is supplied separately. Do not recreate it as an icon font, redraw it, or derive alternative mascot artwork from it. In-app functional icons are a separate system.
