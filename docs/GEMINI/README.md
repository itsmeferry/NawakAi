# NawakAi — Gemini Review Workspace

This directory is the independent review workspace for Google Gemini / AI Studio.

## Purpose

Gemini performs a separate review of NawakAi project artifacts and records its findings here so the ChatGPT review can compare evidence, identify disagreements, and consolidate the Owner-facing decision.

## Rules

1. Review the current repository state, not only copied excerpts or this prompt.
2. Treat owner-approved decisions and explicit scope boundaries as authoritative.
3. Do not silently change source specifications, showcases, implementation files, or owner decisions.
4. Do not claim browser/device/accessibility tests unless actually executed and evidence is recorded.
5. Distinguish **verified**, **inferred**, **not verified**, and **blocked**.
6. Cite exact repository paths and section headings for every material finding.
7. Report disagreements with the ChatGPT audit rather than forcing consensus.
8. Do not mark Phase 01 complete. Only the Owner can approve phase completion after findings and evidence are reviewed.
9. Do not begin Phase 02 or implement production features.
10. Save the final independent report at the exact path requested by the active task prompt.

## Current review task

- Prompt: [Phase 01 Final Audit — Gemini 001](PROMPT-PHASE-01-FINAL-AUDIT-001.md)
- Expected report: [PHASE-01-FINAL-AUDIT-GEMINI-001.md](PHASE-01-FINAL-AUDIT-GEMINI-001.md)

## Review handoff

After Gemini creates the report, ensure it is committed to the repository under `docs/GEMINI/`. The ChatGPT reviewer will inspect the report and prepare a cross-review / consolidated audit.

## Current Final Audit 001 handoff

Gemini must also create a directly viewable, self-contained interactive review page at:
`docs/GEMINI/review/phase-01-final-review-001/index.html`

The review page must expose the remaining component states as working local interactions (bottom sheet, menu, tabs, streaming, empty/error/offline, attachment placeholder, and message actions), with Phone 390px / Tablet 820px / Desktop 1120px presets and Light/Dark mode. Clearly label simulated or non-functional features. The report remains at `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`.

The Android `:app` module is now a preview-only validation harness. Gemini should inspect and, if possible, build it. Report the exact command and environment. Do not claim success without logs or generated APK evidence.


## Archived report — Phase 01 Final Audit 001

- [Gemini independent report](PHASE-01-FINAL-AUDIT-GEMINI-001.md) — original Owner-supplied report archived unchanged.
- Expected interactive review page: `review/phase-01-final-review-001/index.html`. Gemini referenced this page in the audit screenshot, but the HTML source has not yet been supplied to GitHub.
- [ChatGPT cross-review and remediation log](../reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md).

Gemini inspected commit `028b8703acaab94724da3d713070c0234ee24a3c` on 2026-12-04 and returned **NEEDS REVISION**. Preserve that report as historical independent evidence. Follow-up audits must use a new report ID and inspect the latest commit. A Gemini report is not Owner approval.
