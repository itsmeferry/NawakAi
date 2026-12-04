# Typography Scale — Proposal

**Status:** SPECIFICATION REVIEWED — Phase 01; validation pending  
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


## 6. Batch review — typography acceptance contract

**Review state:** SPECIFICATION REVIEWED; visual/device validation pending.

### Token usage contract
- Use the named type roles as semantic tokens; do not assign raw sizes ad hoc inside shared components.
- Primary conversation text: `body-large` (16/24); supporting conversation metadata: `body-small` only when non-essential.
- Screen title: `headline-small` or `headline-medium` according to hierarchy; avoid display styles in routine chat screens.
- Composer input: minimum `body-large`; button and navigation labels: `label-large` / `label-medium`.
- Code content uses a monospace family and may scroll horizontally; surrounding explanation must remain reflowable.
- Weights must communicate hierarchy without relying on color; keep regular body text and medium labels as the default pattern.

### Reflow and scaling checks
- At 200% text scaling / browser zoom, essential text, controls, and actions remain available without clipping.
- Long Indonesian words, URLs, inline code, emoji, and mixed-script content wrap or scroll within their own content region without widening the page.
- Do not truncate assistant messages, errors, labels, or instructions that are necessary to complete a task.
- Verify heading order and screen-reader reading order independently from visual font size.

### Decision boundary
The proposed scale is internally consistent and suitable as a baseline. Exact visual tuning, bundled font selection, and final token freeze remain open until composed screens are reviewed.
