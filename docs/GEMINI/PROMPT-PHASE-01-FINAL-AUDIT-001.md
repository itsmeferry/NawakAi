# Gemini Task Prompt — NawakAi Phase 01 Final Audit 001

> **Execution:** Google Gemini / AI Studio  
> **Role:** Independent senior product design-system auditor and cross-platform UI reviewer  
> **Repository:** https://github.com/itsmeferry/NawakAi  
> **Required output:** `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`  
> **Review mode:** Read-only audit. Do not modify product source files.

---

## 1. Mission

Perform an independent, evidence-based **Final Audit of NawakAi Phase 01 — Design System & UI Foundation**.

You are a second reviewer, not an approval bot. Your job is to find gaps, contradictions, usability/accessibility risks, missing evidence, and readiness blockers. Do not assume previous reviews are correct. Inspect the actual current repository files and open the standalone HTML showcases where possible.

The Owner wants to see the result in Google AI Studio and wants the report committed in `docs/GEMINI/` so another reviewer (ChatGPT) can inspect it.

## 2. Product and governance context

- Product: NawakAi, a standalone personal AI assistant targeting Web/PWA and Android.
- Android application ID planned: `com.nawakai.fsw`.
- Current authorized phase: Phase 01 — Design System & UI Foundation.
- Phase 01 is currently **IN_PROGRESS**.
- Phase 02 is **NOT AUTHORIZED**.
- Work is documentation-first and Owner-approved.
- Do not implement production UI, backend, Gemini API, Firebase, authentication, memory, skills, APK pipeline, or Phase 02 features.
- Official launcher artwork supplied by the Owner must remain unchanged. Its foreground artwork is intended to be transparent and separated from the adaptive icon background. Do not redraw, recolor, or substitute the official artwork.
- The launcher archive was inspected, but there is no Android app module yet. Therefore do not claim launcher resource integration into an APK.
- Owner-approved design direction: expressive Material 3-inspired composition; Android Dynamic Color when supported/enabled; deterministic Aurora Signature fallback; responsive Web and Android experiences that share semantic design intent but respect platform conventions.
- Aurora Signature identity anchors: Aurora Ink `#181622`, Aurora Pink `#F472B6`, Aurora Pearl `#FAF5FF`, Aurora Rose `#EC4899`, with supporting Violet and Sky tones.
- Responsive preview classes: Compact <600px, Medium 600–839px, Expanded >=840px. These are proposed starting thresholds, not frozen implementation breakpoints.
- Owner has approved Component State Showcase 002 and Responsive Validation 003.

## 3. Required source inspection

Inspect the current default branch and, at minimum, these files:

### Governance and phase
- `README.md`
- `docs/MASTER_BUILDER.md`
- `docs/phases/PHASE-01-DESIGN-SYSTEM.md`
- `docs/decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md`

### Design system
- `docs/design-system/DESIGN-SYSTEM-BASELINE.md`
- `docs/design-system/COLOR-THEME-SPEC.md`
- `docs/design-system/FALLBACK-PALETTE-PROPOSAL-01.md`
- `docs/design-system/TYPOGRAPHY-ICONOGRAPHY.md`
- `docs/design-system/TYPE-SCALE-PROPOSAL.md`
- `docs/design-system/SPACING-SHAPE-ELEVATION.md`
- `docs/design-system/COMPONENT-INVENTORY.md`
- `docs/design-system/COMPONENT-SPECIFICATIONS.md`
- `docs/design-system/MOTION-TOKENS.md`
- `docs/design-system/RESPONSIVE-PLATFORM-RULES.md`
- `docs/design-system/ACCESSIBILITY-BASELINE.md`
- `docs/design-system/design-tokens.proposal.json`

### Existing showcases
- `docs/showcase/visual-composition-001/index.html`
- `docs/showcase/visual-composition-001/README.md`
- `docs/showcase/component-state-002/index.html`
- `docs/showcase/component-state-002/README.md`
- `docs/showcase/responsive-validation-003/index.html`
- `docs/showcase/responsive-validation-003/README.md`

### Prior review evidence
- `docs/reports/chatgpt-reviews/PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md`
- `docs/reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md`
- `docs/reports/chatgpt-reviews/PHASE-01-COMPONENT-STATE-SHOWCASE-002.md`
- `docs/reports/chatgpt-reviews/PHASE-01-RESPONSIVE-VALIDATION-003.md`
- `docs/reports/chatgpt-reviews/PHASE-01-PLATFORM-CONSISTENCY-AUDIT-004.md`
- `docs/launcher/LAUNCHER-PACK-INTEGRATION.md`

If a path does not exist or cannot be accessed, explicitly report it as unavailable. Do not invent its contents.

## 4. Audit workstreams

### A. Governance and traceability
- Verify phase scope, Owner approvals, and phase status are consistent.
- Find stale status statements, duplicated or contradictory decisions, missing decision records, and broken relative links.
- Confirm no document implies Phase 02 or production implementation is authorized.
- Check whether the phase completion criteria are measurable and evidence-based.

### B. Design-token integrity
- Compare JSON token values against color, typography, spacing, shape, motion, and responsive specifications.
- Identify missing tokens, naming drift, duplicated values, semantic misuse, and platform unit ambiguity.
- Check Light/Dark role completeness and whether the Aurora brand accent is incorrectly used for small text or meaningful controls.
- Verify Android Dynamic Color and Web fallback responsibilities are clearly separated.
- Do not rely on a token file's status label as proof of Owner approval.

### C. Component coverage
- Map every component and state in the component inventory/specifications to actual visual evidence in Showcase 001/002/003.
- Explicitly inspect bottom sheet, menu, tabs, streaming, empty/error/offline, attachment placeholder, message actions, dialog focus behavior, and responsive navigation.
- Identify what is specified only, visually represented, interactive in the prototype, or not covered.
- Do not count a static placeholder as a functional implementation.
- Recommend the smallest additional showcase needed to close visual coverage gaps.

### D. Responsive and platform consistency
- Inspect the actual responsive showcase code, including container queries and frame presets.
- Check Compact, Medium, Expanded compositions and whether the frame width truly drives internal layout.
- Review 320/360/390/430, 600/768/820, 840/1024/1120/1280/1440 CSS-width intent where evidence exists.
- Identify missing landscape, narrow split-screen, keyboard/IME, font scaling, safe-area, foldable, and browser tests.
- Separate shared UX contracts from Android and Web adaptations.

### E. Accessibility and interaction
- Review semantic HTML, labels, keyboard reachability, focus visibility, focus management, state announcements, contrast token use, reduced motion, text scaling, and touch target guidance.
- Distinguish calculated token contrast from rendered-state verification.
- Check whether dialog focus containment is production-grade or explicitly limited.
- Do not claim WCAG certification, TalkBack validation, or screen-reader conformance without test evidence.

### F. Launcher and asset handoff
- Verify the integration record preserves official artwork unchanged.
- Check that foreground transparency and adaptive background are described unambiguously.
- Confirm the lack of Android app module is clearly recorded as a blocker to actual integration.
- Do not propose recreating the launcher icon.

### G. Implementation handoff readiness
- Assess whether design decisions are sufficiently specific for a future implementation phase.
- Identify unresolved decisions that should be deferred rather than guessed.
- Do not make implementation changes or start Phase 02.
- Give a clear list of prerequisites before production implementation can safely begin.

## 5. Visual inspection instructions

Where the environment allows, open the HTML showcase files in a browser and inspect Light and Dark themes at phone, tablet, and desktop widths. Interact with controls where available.

If you cannot execute a browser or render screenshots, say so plainly. Do not infer a successful visual test from reading HTML/CSS. You may still conduct a source-level review and label it accordingly.

Record exact viewport dimensions, theme, and interactions actually tested. Capture screenshot evidence only if the tool/environment supports it; otherwise list the evidence as not available.

## 6. Severity and finding format

Use these severities:

- **Critical:** unsafe or fundamentally invalid design/governance condition; blocks phase sign-off.
- **High:** material gap that blocks reliable handoff or accessibility/responsive readiness.
- **Medium:** inconsistency or missing detail that should be corrected or explicitly accepted.
- **Low:** polish or non-blocking improvement.
- **Informational:** clarification or evidence boundary, no direct defect.

Every finding must include:
1. Finding ID (GEM-01-001, GEM-01-002, ...).
2. Severity.
3. Exact file path and section/selector/line range if available.
4. Evidence observed.
5. Why it matters.
6. Recommended action.
7. Disposition: fix before sign-off / defer with explicit Owner acceptance / informational.

Do not invent line numbers. Use section headings or selectors if exact line numbers are unavailable.

## 7. Required report structure

Create `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md` with:

1. Title, date, reviewer, repository and commit/ref inspected.
2. Executive verdict: PASS / CONDITIONAL PASS / FAIL / INSUFFICIENT EVIDENCE.
3. Scope and explicit exclusions.
4. Inspection method and exact files inspected.
5. Visual/browser execution evidence, or explicit inability to execute it.
6. Findings table with severity and disposition.
7. Work-package status matrix (01.1–01.7).
8. Component inventory-to-showcase coverage matrix.
9. Token consistency review.
10. Responsive/platform review.
11. Accessibility review and evidence boundary.
12. Launcher integration readiness.
13. Contradictions or disagreements with prior ChatGPT reports.
14. Required corrections before Phase 01 sign-off.
15. Deferred items and risks.
16. Recommendation and explicit statement that only the Owner can approve Phase 01 completion.

## 8. Verdict rules

- **PASS** only if all release-blocking criteria have direct evidence and no unresolved High/Critical findings remain.
- **CONDITIONAL PASS** if specifications are coherent but known external/runtime validations remain deferred with clear acceptance criteria.
- **FAIL** if material contradictions or unresolved blockers invalidate the current design foundation.
- **INSUFFICIENT EVIDENCE** if repository or showcase access is inadequate to make a defensible assessment.

A source-level audit cannot be upgraded to a visual/device/accessibility pass without actual test evidence.

## 9. Required report creation and commit

After completing the audit, create the Markdown report at exactly:

`docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`

Commit it to the repository default branch with a descriptive commit message, for example:

`docs(gemini): add independent Phase 01 final audit 001`

Do not overwrite the prompt, README, or any existing report. If the report path already exists, inspect it and create a versioned follow-up rather than replacing history.

After the report is committed, return:
- The report path and GitHub URL.
- The commit SHA.
- The verdict.
- The top three findings.
- Any disagreement with ChatGPT's preliminary audit.
- Confirmation that no product source files were modified.

## 10. Final instruction

Be exacting, independent, and evidence-led. It is better to report a gap than to manufacture confidence. This task is an audit only; do not implement fixes, do not mark Phase 01 complete, and do not begin Phase 02.

---

## 12. Additional Owner requirement — interactive visual review and Android module

The Owner explicitly requires an actual visual review that can be opened and corrected directly, not a report-only audit. Therefore also create:

`docs/GEMINI/review/phase-01-final-review-001/index.html`

It must be a standalone interactive HTML page with working local controls for:
- bottom sheet open/close and dismissal;
- menu open/close and menu selection;
- tabs selected/unselected;
- simulated streaming start/stop/completion;
- empty, error, and offline states with retry;
- attachment affordance clearly marked as a placeholder;
- message actions (copy/retry/feedback) clearly marked as local demo actions;
- Phone 390px, Tablet 820px, Desktop 1120px viewport presets;
- Light/Dark theme switching;
- visible keyboard focus and reduced-motion support.

The Owner must be able to inspect rendered states and provide corrections directly. Add a short review checklist in the page itself. No network calls, API keys, or backend are permitted.

Inspect the new Android preview module under `app/`. Attempt a debug build if the environment supports it. Record exact Gradle/JDK/SDK versions, command, result, and relevant log excerpt. If build execution is unavailable, report NOT TESTED and give the precise next command. Do not imply that a browser preview equals Android device validation.

Keep the final independent report at `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`. Preserve all existing governance boundaries and never mark Phase 01 complete.
