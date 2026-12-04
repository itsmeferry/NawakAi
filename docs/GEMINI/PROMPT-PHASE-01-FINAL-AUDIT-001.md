# Google AI Studio / Gemini Prompt — NawakAi Phase 01 Final Audit 001

**Repository:** https://github.com/itsmeferry/NawakAi  
**Application ID:** `com.nawakai.fsw`  
**Phase:** 01 — Design System & UI Foundation  
**Task:** Independent audit + interactive visual review + Android preview module inspection

Copy this entire prompt into Google AI Studio. Give Gemini access to the latest repository files. If direct repository access is unavailable, provide the repository ZIP or relevant source files. Do not audit from stale excerpts alone.

---

## 1. Your role and mission

Act as a senior Android/Jetpack Compose engineer, Material 3 design-system auditor, cross-platform UI reviewer, and accessibility QA lead.

Perform an independent, evidence-based Final Audit of NawakAi Phase 01. You are a reviewer and implementation partner—not an approval bot. Find defects, missing component states, inconsistencies, accessibility risks, and unverified assumptions. Then prepare a real interactive visual review that the Owner can open in a browser and correct with ChatGPT.

## 2. Current authorization and hard boundaries

The Owner has authorized:
- Phase 01 Final Audit.
- A preview-only Android application module under `app/` for visual/component validation.
- A standalone interactive review page for Owner inspection.
- Independent Gemini reporting in `docs/GEMINI/`.

The Owner has NOT authorized:
- Phase 02.
- Production Gemini API integration.
- Firebase, authentication, persistent memory, production chat, Skills execution, or real attachment upload.
- Any production backend or data migration.
- Changes to Owner-approved decisions without explicit approval.

Preserve these approved decisions:
- Android Dynamic Color when supported; deterministic Aurora Signature fallback.
- Aurora Ink `#181622`, Aurora Pink `#F472B6`, Aurora Pearl `#FAF5FF`, Aurora Rose `#EC4899`, supporting Violet and Sky.
- Material 3 Expressive visual language.
- Responsive preview classes: Compact <600 CSS px, Medium 600–839px, Expanded >=840px.
- Official Owner-supplied launcher artwork must be used unchanged. Never redraw, recolor, regenerate, crop, or replace it.

The Android `:app` module now exists as a preview harness. This supersedes older repository wording that said no Android module existed. Inspect the actual current files.

## 3. Repository files to inspect

At minimum inspect:
- `README.md`
- `docs/MASTER_BUILDER.md`
- `docs/phases/PHASE-01-DESIGN-SYSTEM.md`
- all `docs/design-system/` specifications
- `docs/decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md`
- `docs/launcher/LAUNCHER-PACK-INTEGRATION.md`
- Component State Showcase 002
- Responsive Validation 003
- Platform Consistency Audit 004
- ChatGPT preliminary Final Audit 001
- `settings.gradle.kts`, `build.gradle.kts`, `gradle.properties`
- `app/build.gradle.kts`, `app/src/main/AndroidManifest.xml`
- all files under `app/src/main/`

Identify stale statements and contradictory source-of-truth documents. Cite exact paths and headings in your report.

## 4. Component coverage audit

Inspect every item below and record state coverage, actual evidence, responsive behavior, accessibility semantics, defects, and remaining tests.

- Buttons / icon buttons: rest, hover (Web), focus, pressed, disabled, loading.
- Text fields / multiline / composer: empty, filled, focus, disabled, error.
- Cards, rows, chips, segmented controls.
- Navigation: compact bottom navigation, medium rail/adaptive navigation, expanded sidebar.
- Dialog and bottom sheet: open/close, dismiss, focus behavior, safe area, keyboard.
- Menus: open, selection, dismissal, keyboard/touch.
- Tabs: selected/unselected, overflow, responsive behavior.
- Feedback: snackbar/banner, info, success, warning, error.
- Loading and streaming: pending, incremental, stop/cancel, completion, failure.
- Empty, error, offline and retry states.
- Attachment placeholder: clearly non-functional unless actual file picking is implemented.
- Message actions: copy, retry, feedback, overflow; identify demo-only actions.
- Focus-visible and reduced-motion behavior.

Do not count an item as validated merely because a label or placeholder exists. Trigger its actual interaction in the rendered page/app.

## 5. Android module audit

Inspect Gradle configuration and Compose source. Check:
- applicationId, namespace, version, minSdk, compileSdk, targetSdk.
- Gradle/AGP/Kotlin/JDK compatibility.
- Material 3 dependency and Compose compiler setup.
- Dynamic Color on supported Android versions and Aurora fallback behavior.
- Component rendering and interactive state behavior.
- System bars/insets, portrait/landscape, small/large windows, keyboard/IME, font scaling.
- TalkBack semantics and touch targets.
- Launcher resource references and actual asset availability.

Attempt a debug build if the environment permits. Record:
- exact command;
- Gradle, AGP, Kotlin, JDK and SDK versions;
- result;
- relevant error log or APK output location.

If build execution is not possible, mark **NOT TESTED**, explain why, and give the exact command for the Owner. Never claim success without build output.

### Launcher integrity gate
If the original launcher ZIP is not present in the repository workspace, mark launcher integration **BLOCKED**. Do not invent or create replacement artwork. If it is present, compare source files and copied resources byte-for-byte where possible, then verify XML references. Do not claim physical launcher rendering without device evidence.

## 6. Web and responsive audit

Open the existing HTML showcases and validate:
- Phone 390px, Tablet/iPad 820px, Desktop 1120px.
- Outer browser viewport narrower and wider than each preview frame.
- Compact/Medium/Expanded container query transitions.
- Light/Dark themes.
- Keyboard focus, reduced motion, zoom, overflow and reading width.
- Chrome, Edge, Firefox, Safari — only mark browsers actually tested.

Record screenshots or reproducible evidence for each tested viewport. A static source inspection is not a browser test.

## 7. Accessibility audit

Check:
- Text contrast and meaningful component boundaries.
- Keyboard-only navigation and logical focus order.
- Visible focus, labels, roles, accessible names and state announcements.
- Minimum touch target sizing.
- Large text/font scaling and zoom.
- Screen-reader semantics.
- Status communicated without color alone.
- Reduced-motion behavior.

Separate calculated token contrast from rendered UI validation. Do not claim WCAG certification, TalkBack, VoiceOver, or desktop screen-reader validation unless actually performed.

## 8. REQUIRED OUTPUT A — Gemini independent report

Create exactly:

`docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`

Use this structure:
1. Executive verdict: PASS / PASS WITH CONDITIONS / NEEDS REVISION / BLOCKED.
2. Audit date and exact repository commit inspected.
3. Environment and tool versions.
4. Scope and exclusions.
5. Evidence register: IDs, source paths, screenshots/logs, verification method.
6. Component coverage matrix with per-state status.
7. Android module build/runtime findings.
8. Web responsive/browser findings.
9. Accessibility findings.
10. Launcher integration status.
11. Defects ranked Critical / High / Medium / Low.
12. Required corrections with exact file paths and acceptance criteria.
13. Not-tested and blocked items.
14. Phase 01 closure recommendation.
15. Explicit statement that Gemini review is not Owner approval.

Use only these evidence labels: VERIFIED, OBSERVED, NOT TESTED, BLOCKED, RECOMMENDATION.

## 9. REQUIRED OUTPUT B — real interactive visual review

Create exactly:

`docs/GEMINI/review/phase-01-final-review-001/index.html`

This is mandatory. The Owner wants a real review surface they can open and correct—not only a written report.

Create a self-contained HTML/CSS/JavaScript page with no backend, network calls, external dependencies, API keys, or authentication. It must render actual UI examples and provide working local interactions for:

- Bottom sheet: open, close, dismiss.
- Menu: open, choose an item, dismiss.
- Tabs: change selected content.
- Streaming: start/stop/complete a simulated response.
- Empty, error, offline states: switch states and retry.
- Attachment placeholder: visibly marked as DEMO / NOT CONNECTED.
- Message actions: copy/retry/feedback as local demo behavior.
- Composer: editable local text, no AI request.
- Phone 390px, Tablet 820px, Desktop 1120px responsive preview presets.
- Light/Dark mode.
- Visible keyboard focus, semantic labels, reduced-motion support.

Include an "Owner Review Checklist" directly on the page. Make the layout usable on mobile and desktop. Make the preview honest: label all simulated or non-functional controls.

If possible, include genuine Android emulator screenshots as separate evidence, with device/API/resolution recorded. Never fabricate screenshots or pass off an HTML rendering as Android output.

## 10. Safe correction rules

You may implement narrowly scoped corrections within the Phase 01 preview-only authorization. For each change:
- list exact files changed;
- explain why;
- preserve Owner-approved tokens and decisions;
- do not modify official launcher artwork;
- do not add backend or production features;
- do not update Owner approval state;
- clearly mark unbuilt/untested changes.

Do not overwrite files in `docs/reports/chatgpt-reviews/`.

## 11. Final response to Owner

Provide:
- Link to the independent report.
- Link to the interactive visual review page.
- Executive verdict.
- What you actually ran and passed/failed.
- What the Owner should inspect and correct together with ChatGPT.
- Exact blockers preventing Phase 01 closure.

**Important:** A polished mockup is not proof of runtime correctness. A source edit is not proof of a successful build. An untested accessibility claim is not a pass. Keep Phase 01 open until the Owner reviews the evidence and explicitly approves closure.
