# PHASE 01 — Design System & UI Foundation

**Status:** IN_PROGRESS  
**Owner decisions:** Repository initialization APPROVED; Dynamic Color direction APPROVED; launcher-led Aurora Signature palette approved as deterministic brand fallback.  
**Scope:** Design-system definition and UI foundation only.

## 1. Objective

Establish a coherent, accessible, responsive design language for NawakAi across Web PWA and Android. The visual direction follows Android 17-era Material 3 Expressive principles while preserving NawakAi's own product identity.

## 2. Confirmed decisions

- Repository initialization is approved.
- Dynamic Color is the primary Android color strategy.
- Brand fallback direction is the launcher-led Aurora Signature palette (Aurora Ink / Pink / Pearl / Rose) with supporting Violet and Sky tones.
- Surface direction is Cool Neutral.
- Web and Android share semantic design tokens where practical.
- Official launcher artwork supplied by the Owner must be integrated unchanged; it is not a redesign task.
- Phase completion requires evidence, audit, and explicit Owner approval.

## 3. Work packages

| ID | Work package | Deliverable | Current status |
|---|---|---|---|
| 01.1 | Design principles and visual identity | Design principles specification | BASELINED |
| 01.2 | Color system and Dynamic Color | Semantic roles, fallback palette, theme rules | DIRECTION APPROVED; TEXT-ROLE CONTRAST AUDIT RECORDED; RENDERED DYNAMIC-COLOR CHECK PENDING |
| 01.3 | Typography and iconography | Type scale and icon rules | SPECIFICATION REVIEWED; CROSS-PLATFORM CONSISTENCY REVIEW RECORDED; SCALE/DEVICE VALIDATION PENDING |
| 01.4 | Spacing, shape and elevation | Layout and surface tokens | SPECIFICATION REVIEWED; CROSS-PLATFORM CONSISTENCY REVIEW RECORDED; DEVICE TUNING PENDING |
| 01.5 | Component foundation | Component inventory and behavior contracts | SPECIFICATION REVIEWED; SHOWCASE 002 OWNER-APPROVED; FULL INVENTORY COVERAGE PENDING |
| 01.6 | Motion and interaction | Motion tokens and interaction rules | SPECIFICATION REVIEWED; REDUCED-MOTION HOOKS IN SHOWCASES; DEVICE/INTERACTION VALIDATION PENDING |
| 01.7 | Responsive and platform foundation | Breakpoints and platform adaptation rules | SHOWCASE 003 OWNER-APPROVED; RESPONSIVE RULE ALIGNMENT RECORDED; PHYSICAL DEVICE/BROWSER MATRIX PENDING |

## 4. Design principles

1. **Conversation-first:** the assistant's conversation is the primary product surface.
2. **Calm clarity:** reduce visual noise and prioritize readable content.
3. **Expressive, not ornamental:** expressive shapes and motion clarify hierarchy and interaction.
4. **Adaptive by default:** support compact phones, large phones, tablets, and desktop.
5. **Semantic theming:** components consume semantic roles rather than hard-coded colors.
6. **Progressive disclosure:** advanced controls and skill options appear when relevant.
7. **Accessible interaction:** clear focus, adequate contrast, scalable text, and reduced-motion support.
8. **Platform respect:** share the design language while honoring platform navigation, insets, and input conventions.

## 5. Visual identity boundary

NawakAi should feel modern, friendly, intelligent, and dependable. The interface may use rounded containers, layered surfaces, restrained translucency, and subtle motion. Do not introduce an unrelated mascot, redraw the official launcher character, or use launcher artwork as a substitute for a complete UI identity system.

## 6. Color strategy

Android Dynamic Color is the approved primary strategy. If unavailable or disabled, use the launcher-led Aurora Signature fallback: Aurora Ink / Pink / Pearl / Rose with supporting Violet and Sky tones.

- Android derives its theme from the system-provided scheme when supported and enabled.
- Web offers System, Light, and Dark with deterministic NawakAi fallback colors.
- Browser wallpaper extraction is not assumed.
- Components use semantic tokens.
- Contrast must be checked for both generated and fallback schemes.

References:
- `../decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md`
- `../design-system/FALLBACK-PALETTE-PROPOSAL-01.md`
- `../design-system/COLOR-THEME-SPEC.md`

Direction is approved. The defined Light/Dark semantic text-role contrast audit is recorded in `../reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md`. Rendered-state and Android Dynamic Color contrast validation remain pending.

## 7. Typography and iconography

Typography prioritizes chat readability, long-form assistant responses, compact metadata, and clear control labels. Use display, headline, title, body, label, supporting, and code roles. Start with platform system sans-serif stacks; decide bundled fonts only after licensing and rendering review.

References:
- `../design-system/TYPOGRAPHY-ICONOGRAPHY.md`
- `../design-system/TYPE-SCALE-PROPOSAL.md`

Do not recreate the official launcher artwork as an in-app icon set.

## 8. Shape, spacing, and surfaces

Use the documented spacing, shape, and elevation tokens. Maintain a 4dp/4px base rhythm. Establish page, surface, elevated, and nested surface roles. Frosted glass is optional and must retain contrast and opaque fallback.

Reference: `../design-system/SPACING-SHAPE-ELEVATION.md`.

## 9. Component foundation

Cover buttons, inputs, chat composer, cards, rows, chips, navigation, dialogs, sheets, menus, tabs, feedback, loading, streaming, empty, error, and offline states.

References:
- `../design-system/COMPONENT-INVENTORY.md`
- `../design-system/COMPONENT-SPECIFICATIONS.md`

These are design contracts only; no production feature behavior is implemented in Phase 01.

## 10. Motion and interaction

Use motion to communicate state and spatial relationships. Proposed durations and easing intent are documented. Respect reduced-motion preferences. Android back behavior and edge-to-edge treatment remain platform-specific implementation requirements.

Reference: `../design-system/MOTION-TOKENS.md`.

## 11. Responsive and platform foundation

Design for compact mobile, medium mobile/tablet, expanded tablet/desktop, and installable PWA. Proposed starting widths are documented but must be validated against actual compositions and Android window size behavior.

References:
- `../design-system/RESPONSIVE-PLATFORM-RULES.md`
- `../design-system/ACCESSIBILITY-BASELINE.md`

## 12. Out of scope

- Production authentication.
- Gemini API integration.
- Firebase implementation and security rules.
- Persistent memory implementation.
- Skill execution and migration.
- APK release pipeline.
- Feature implementation belonging to later phases.

## 13. Review and completion gate

Phase 01 can move to READY_FOR_AUDIT when:
- All seven work packages have complete specifications.
- Semantic token tables and component contracts are reviewed.
- Responsive rules are checked against representative screen compositions.
- Visual review material exists for Light, Dark, and Dynamic Color behavior.
- Accessibility and contrast checks are recorded.
- Open decisions are resolved or explicitly deferred.

It can move to COMPLETE only after audit findings are resolved or explicitly deferred and the Owner approves the final report.

## 14. Batch review update — 2026-12-04

The Owner requested a parallel review pass across Typography, Spacing & Shape, Components, Motion, Responsive, and Accessibility. The six specifications now include explicit usage contracts, acceptance checks, validation scenarios, and approval boundaries. This is a documentation/specification review only. No UI implementation, visual screenshot audit, runtime test, device test, or accessibility certification is claimed.

Current consolidated state:
- Typography: specification reviewed; cross-platform token intent consistent; font scaling/rendering validation pending.
- Spacing & Shape: shared 4-unit rhythm and semantic aliases documented; device-level tuning pending.
- Components: contracts reviewed; Component State Showcase 002 Owner-approved; remaining inventory states need later coverage.
- Motion: policy and reduced-motion rules documented; runtime/device interaction validation pending.
- Responsive: Responsive Validation 003 Owner-approved; physical device/browser matrix pending.
- Accessibility: semantic text-role contrast calculations recorded; rendered controls and assistive-technology evidence pending.

## 15. Change log

- Initial baseline created after repository initialization and Dynamic Color approval.
- Historical baseline Palette A (Indigo Blue + Soft Violet) was superseded on 2026-12-04 by the launcher-led Aurora Signature palette.
- Owner approved Cool Neutral surface direction.
- Added detailed typography, spacing, shape, elevation, component, motion, responsive, and accessibility specifications.
- Rendered Dynamic Color validation, complete component coverage, physical device/browser testing, and assistive-technology evidence remain open.

## 16. Visual Composition 001 — expressive revision

On 2026-12-04, the Owner selected Visual Composition direction B: **More Expressive**. The standalone HTML showcase was revised with stronger Material 3 Expressive shape language, then aligned to the official Aurora Signature palette (Aurora Ink, Pink, Pearl, and Rose) with supporting Violet/Sky tones. Conversation-first hierarchy, responsive behavior, reduced-motion support, and the existing fallback color strategy remain in scope.

The Owner also supplied `NawakAi-Launcher-W.zip`. The archive was inspected and its inventory/integration gate documented in `../launcher/LAUNCHER-PACK-INTEGRATION.md`. The package identifies #01 Aurora Signature as the default variant. The artwork must be used unchanged.

Launcher resource installation into an Android module remains pending because the current Phase 01 repository work does not yet contain `app/src/main/res/`. Archive inspection must not be represented as APK integration or device validation.

Current state:
- Expressive showcase revision: CREATED; Owner review pending.
- Launcher archive inspection: COMPLETE.
- Android launcher resource integration: PENDING Android app module.
- Screenshot, contrast, browser, and physical-device validation: PENDING.
- Phase 01: IN_PROGRESS; no authorization to begin Phase 02.


## Aurora Signature Color Alignment 001 — 2026-12-04

Owner supplied the official launcher ZIP again. The archive preview identifies #01 Aurora Signature (Default): background `#181622`, accent `#F472B6`; #02 Aurora Pearl Light references background `#FAF5FF`, accent `#EC4899`. Phase 01 color fallback and showcase have been aligned to this palette. Android Dynamic Color remains an optional system mode, with Aurora fallback. See `docs/reports/chatgpt-reviews/PHASE-01-AURORA-COLOR-ALIGNMENT-001.md`. Status remains IN_PROGRESS pending Owner review, contrast checks, and device/browser validation.


## Component & Semantic Contrast Audit 001 — 2026-12-04

The proposed Light/Dark semantic text-role pairs have been contrast-calculated and all defined pairs meet the 4.5:1 normal-text target. Aurora Pink on Pearl is restricted to decorative use; low-contrast OutlineVariant tokens are reserved for decorative separators. The standalone HTML showcase now demonstrates visible keyboard focus, a disabled control state, and an invalid-input styling hook. Full rendered component, browser, device, and assistive-technology validation remains pending. See `../reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md`. Phase 01 remains IN_PROGRESS.


## Component State Showcase 002 — 2026-12-04

The Owner approved the interactive component-state gallery. The artifact is retained at `../showcase/component-state-002/index.html`; it covers action hierarchy and states, input states, selection/navigation, feedback, loading, overlays, Light/Dark theme, keyboard focus, basic dialog focus behavior, and responsive grid adaptation. It remains a design-review prototype only, not production UI, Android Compose parity, or device/accessibility validation. See `../reports/chatgpt-reviews/PHASE-01-COMPONENT-STATE-SHOWCASE-002.md`.

## Responsive Validation 003 — 2026-12-04

Following Owner approval of Component State Showcase 002, a standalone responsive composition preview was added at `../showcase/responsive-validation-003/index.html`. It provides Phone (390px), Tablet/iPad (820px), and Desktop (1120px) CSS-width presets with Light/Dark switching. The preview is a browser-based composition aid only; physical-device/browser validation and final breakpoint tuning remain pending. See `../reports/chatgpt-reviews/PHASE-01-RESPONSIVE-VALIDATION-003.md`. The Owner approved the composition. A follow-up consistency correction makes the preview use container queries, aligning the selected frame width with Compact (<600px), Medium (600–839px), and Expanded (>=840px) composition rules. Physical device/browser validation remains pending; Phase 01 remains IN_PROGRESS.


## Platform Consistency Audit 004 — 2026-12-04

The Owner approved Responsive Validation 003 and authorized the next consistency review. Audit 004 reconciles responsive classes, platform-specific behavior, Owner approval statuses, and remaining evidence boundaries. A preview defect was corrected: responsive validation now uses container queries so each selected Phone/Tablet/Desktop frame actually drives its internal composition. Proposed responsive classes are aligned to Compact (<600px), Medium (600–839px), and Expanded (>=840px). See `../reports/chatgpt-reviews/PHASE-01-PLATFORM-CONSISTENCY-AUDIT-004.md`. The design contracts are internally aligned at specification level; Phase 01 remains IN_PROGRESS pending rendered Dynamic Color checks, full component coverage, browser/device testing, accessibility evidence, and final audit.


## 17. Phase 01 Final Audit 001 — 2026-12-04

The Owner requested a Final Audit and an independent parallel review by Google Gemini / AI Studio. The audit is open; this entry records the review workflow and does not mark the phase complete.

- ChatGPT preliminary audit: `../reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md`.
- Gemini review workspace: `../GEMINI/README.md`.
- Gemini task prompt: `../GEMINI/PROMPT-PHASE-01-FINAL-AUDIT-001.md`.
- Expected Gemini report: `../GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`.
- Current audit focus: governance/status reconciliation, design-token integrity, complete component coverage, responsive/platform evidence, accessibility evidence boundaries, and launcher handoff readiness.
- No source implementation changes, production app work, or Phase 02 work are authorized by this audit.

**Current phase status: IN_PROGRESS — FINAL AUDIT OPEN; GEMINI INDEPENDENT REPORT PENDING; OWNER SIGN-OFF NOT GRANTED.**


## 17A. Owner authorization addendum — Android preview and Final Audit (2026-12-04)

The Owner has authorized creation of a preview-only Android app module for Phase 01 Final Audit. This supersedes the historical note in Section 12/16 that no Android app module may be created during Phase 01. The module is a validation harness only; it does not authorize production AI, Firebase, authentication, persistent memory, production chat, Skills execution, or Phase 02.

- Android source module: `app/` (Kotlin + Jetpack Compose + Material 3).
- Initial component previews: bottom sheet, menu, tabs, streaming, empty/error/offline/loading, attachment placeholder, and message action affordances.
- Build and emulator/device validation: PENDING.
- Official launcher integration: BLOCKED until the original Owner-supplied binary archive is available in the repository workspace.
- Gemini independent audit report: `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`.
- Gemini interactive review page: `docs/GEMINI/review/phase-01-final-review-001/index.html`.
- ChatGPT preliminary audit: `../reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md`.

Phase 01 remains IN_PROGRESS. The preview module and independent review do not constitute runtime/device validation or Owner approval.


## 18. Gemini Final Audit cross-review and remediation — 2026-12-05

The Owner supplied a Gemini audit screenshot with verdict **NEEDS REVISION**. Findings were cross-checked against current repository source and corrected where safely possible.

Applied:
- Compose `CoverageCard` duplicate content-lambda correction.
- Separated local composer draft state from the assistant demo message.
- Added local clipboard copy and snackbar feedback for demo actions.
- Replaced no-op bottom-sheet chips with snackbar feedback.
- Added local feedback affordances.
- Made system bars follow the active Material color scheme rather than hard-coded Aurora Ink.
- Reconciled legacy Indigo palette documents as superseded by Aurora Signature.
- Corrected Master Builder preview SDK target from API 37 to API 36.
- Corrected Responsive Validation 003 class labels to Medium 600–839px and Expanded >=840px; improved meaningful border tokens.

Evidence:
- ChatGPT cross-review and correction log: `../reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md`.
- Android CI run 47332707623 caught the original duplicate Column content argument.
- Android CI run 47465145306 caught an unresolved bottom-sheet snackbar callback after the first fix.
- Latest source commits trigger another CI build; no successful APK is claimed until that run completes successfully.

Gemini's screenshot shows an independent report and HTML review in its Owner Inspection Portal. The expected `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md` and `docs/GEMINI/review/phase-01-final-review-001/index.html` paths were not found in GitHub at cross-review time (404). They are not yet verified as committed repository artifacts.

Still blocked / unverified:
- Official launcher ZIP unavailable in the repository workspace; `app/src/main/res/` still needs original resources.
- Live browser matrix, Android emulator/physical device, keyboard/IME, font scale, TalkBack, screen reader, and rendered border checks remain untested.
- Phase 01 remains IN_PROGRESS; Phase 02 is NOT AUTHORIZED.


### Android build evidence update — 2026-12-05

The preview-only Android module successfully passed GitHub Actions run [47465356940](https://github.com/itsmeferry/NawakAi/actions/runs/47465356940), executing `:app:assembleDebug` with JDK 17, Gradle 8.11.1, Android SDK 36. Artifact `nawakai-android-preview-debug` was uploaded. This is compile/package evidence only; emulator/device installation, launcher, Dynamic Color, IME, font-scale, and assistive-technology checks remain pending. See the detailed ChatGPT audit report.


## 19. UI Refinement 006 — Adaptive Layout & Chat Workspace

Owner said to continue to the next UI step after UI Refinement 005.

Implemented in `app/src/main/java/com/nawakai/fsw/MainActivity.kt`:
- Compact (<600dp): bottom navigation.
- Medium (600–839dp) and Expanded (>=840dp): Navigation Rail.
- Centered and width-constrained workspace: 900dp Medium, 1120dp Expanded.
- Adaptive class label displayed in the workspace header for inspection.
- Conversation message region scrolls independently from a docked composer surface.
- Composer supports up to five lines and keeps the send action disabled for an empty draft.
- AI/API, file upload, and account behavior remain local-only placeholders.

Report: `../reports/chatgpt-reviews/PHASE-01-UI-REFINEMENT-006.md`.

Commit: `d99a8d6e53c37dd76448c82d8e5671cea7ebd157`.  
Build run: [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212) — check final result before marking build verified.

The width classes are initial Compose window-width rules. They still require rendered checks on phone, tablet, landscape, split-screen, keyboard-open, and large-font configurations. This does not constitute a desktop app or browser/PWA implementation.

**Phase 01 remains IN_PROGRESS. Phase 02 is NOT AUTHORIZED.**


### UI Refinement 006 — build verification update

GitHub Actions run [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212) passed `:app:assembleDebug` for commit `d99a8d6e53c37dd76448c82d8e5671cea7ebd157`. Artifact `nawakai-android-preview-debug` (ID `15910251476`) was uploaded. Interactive responsive review: `../showcase/adaptive-layout-006/index.html`. Full evidence: `../reports/chatgpt-reviews/PHASE-01-UI-REFINEMENT-006.md`.

Compilation and packaging are verified; physical-device/tablet rendering, keyboard/IME, font scale, TalkBack, and desktop/browser parity are still not verified.
