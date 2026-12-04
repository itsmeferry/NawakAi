# Typography Scale — Proposal

**Status:** PROPOSED — Phase 01  
**Font direction:** System sans-serif first; custom font decision deferred.

## 1. Proposed type scale

Values are starting points for visual composition. Android values are sp; Web values are px equivalents. Final line heights and weights must be verified in UI mockups.

| Token | Size | Line height | Weight | Use |
|---|---:|---:|---|---|
| display-large | 57 | 64 | Regular | Rare hero |
| display-medium | 45 | 52 | Regular | Onboarding emphasis |
| headline-large | 32 | 40 | Regular | Main page title |
| headline-medium | 28 | 36 | Regular | Section title |
| headline-small | 24 | 32 | Regular | Compact page title |
| title-large | 22 | 28 | Medium | Panel/card title |
| title-medium | 16 | 24 | Medium | List/card heading |
| title-small | 14 | 20 | Medium | Compact heading |
| body-large | 16 | 24 | Regular | Main conversation |
| body-medium | 14 | 20 | Regular | Supporting content |
| body-small | 12 | 16 | Regular | Dense supporting content |
| label-large | 14 | 20 | Medium | Main button label |
| label-medium | 12 | 16 | Medium | Chip/navigation label |
| label-small | 11 | 16 | Medium | Compact metadata |

## 2. Reading rules

- Default assistant response uses body-large or body-medium depending on density.
- Avoid body-small for primary conversation text.
- Limit desktop reading line length to a comfortable measure.
- Use paragraph spacing to separate ideas.
- Tables and code blocks may use a more compact scale while remaining legible.
- Support text scaling without clipping or truncation of essential information.

## 3. Font stack

Proposed initial stack:
- Android: platform sans-serif.
- Web: system UI sans-serif stack.
- Code: platform monospace stack.

A bundled typeface requires a separate licensing, file-size, and rendering review.

## 4. Validation checklist

- Indonesian language and punctuation.
- Latin extended glyphs and emoji.
- Long URLs and unbroken code tokens.
- Large accessibility text settings.
- Narrow viewport and landscape layout.
- Light and Dark contrast.
- Screen-reader reading order.

## 5. Approval boundary

The scale is a working proposal, not a final locked implementation token set. It requires Owner review after screen mockups are available.
