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