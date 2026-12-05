# NawakAi

Standalone personal AI assistant for Web PWA and Android.

The repository uses a documentation-first, Owner-approved workflow. The current authorized work is **Phase 01 — Design System & UI Foundation**.

## Start here

- [Master Builder](docs/MASTER_BUILDER.md)
- [Phase 01 specification](docs/phases/PHASE-01-DESIGN-SYSTEM.md)
- [Design System baseline](docs/design-system/DESIGN-SYSTEM-BASELINE.md)
- [Owner decision: Dynamic Color and brand fallback](docs/decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md)

## Design system documents

- [Color and theme specification](docs/design-system/COLOR-THEME-SPEC.md)
- [Fallback palette proposal](docs/design-system/FALLBACK-PALETTE-PROPOSAL-01.md)
- [Typography and iconography](docs/design-system/TYPOGRAPHY-ICONOGRAPHY.md)
- [Type scale proposal](docs/design-system/TYPE-SCALE-PROPOSAL.md)
- [Spacing, shape, and elevation](docs/design-system/SPACING-SHAPE-ELEVATION.md)
- [Component inventory](docs/design-system/COMPONENT-INVENTORY.md)
- [Component specifications](docs/design-system/COMPONENT-SPECIFICATIONS.md)
- [Motion tokens](docs/design-system/MOTION-TOKENS.md)
- [Responsive and platform rules](docs/design-system/RESPONSIVE-PLATFORM-RULES.md)
- [Accessibility baseline](docs/design-system/ACCESSIBILITY-BASELINE.md)
- [Responsive launcher transparency review 001](docs/reports/chatgpt-reviews/PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md)
- [Component and semantic contrast audit 001](docs/reports/chatgpt-reviews/PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md)
- [Component State Showcase 002](docs/showcase/component-state-002/index.html)
- [Component State Showcase 002 review](docs/reports/chatgpt-reviews/PHASE-01-COMPONENT-STATE-SHOWCASE-002.md)
- [Responsive Validation 003](docs/showcase/responsive-validation-003/index.html)
- [Responsive Validation 003 review](docs/reports/chatgpt-reviews/PHASE-01-RESPONSIVE-VALIDATION-003.md)
- [Platform Consistency Audit 004](docs/reports/chatgpt-reviews/PHASE-01-PLATFORM-CONSISTENCY-AUDIT-004.md)

## Phase 01 Final Audit

- [ChatGPT preliminary Final Audit 001](docs/reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md)
- [Gemini independent audit prompt](docs/GEMINI/PROMPT-PHASE-01-FINAL-AUDIT-001.md)
- [Gemini review workspace](docs/GEMINI/README.md)
- Gemini report expected at `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md` after the Owner runs the prompt in Google AI Studio.

## Current status

- Repository initialization: approved.
- Phase 01: in progress; Final Audit 001 opened (ChatGPT preliminary review + Gemini independent review pending).
- Color direction: Android Dynamic Color when supported; Aurora Signature launcher palette as deterministic fallback.
- Responsive concept review: recorded for phone, tablet/iPad, and desktop; physical/browser validation pending.
- Semantic token contrast audit 001: completed for defined text-role pairs.
- Component State Showcase 002: Owner-approved interactive visual prototype.
- Responsive Validation 003: Owner-approved responsive composition prototype; container-query correction recorded.
- Platform Consistency Audit 004: specification consistency corrections applied; final runtime/device validation pending.
- Production app implementation: not yet authorized by Phase 01.

## Governance

A phase is marked complete only after deliverables are reviewed, validation evidence is recorded, and the Owner explicitly approves the final report.


## Android Phase 01 Preview Module

- [Android module setup and limitations](app/README.md)
- [Android app source](app/src/main/java/com/nawakai/fsw/MainActivity.kt)
- [Android preview build workflow](.github/workflows/android-preview-build.yml)

The Android module is a local UI validation harness only. Debug APK builds are verified in GitHub Actions; runtime/device validation remains pending. Production AI/backend features remain out of scope.

## Gemini Final Audit — Owner Visual Review

- [Gemini review workspace](docs/GEMINI/README.md)
- [Gemini Final Audit prompt](docs/GEMINI/PROMPT-PHASE-01-FINAL-AUDIT-001.md)
- [Independent Gemini report (committed)](docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md)
- Interactive visual review HTML: not yet committed; request export from Gemini Owner Inspection Portal

Gemini report has been returned and archived. The interactive review HTML still needs export/commit for direct repository review. Phase 01 remains open until evidence and Owner approval.


## Phase 01 Final Audit — latest status (2026-12-05)

- Gemini verdict: **NEEDS REVISION**; report is committed under `docs/GEMINI/`.
- ChatGPT cross-review/remediation log: [Final Audit 001](docs/reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md).
- Android debug build: verified on run [47465356940](https://github.com/itsmeferry/NawakAi/actions/runs/47465356940); adaptive UI pass [006](docs/reports/chatgpt-reviews/PHASE-01-UI-REFINEMENT-006.md) is awaiting CI.
- Official launcher archive is available in the Owner-provided attachment/Library; repository import still requires one upload to `assets/launcher/NawakAi-Android-Launcher-Resources.zip`.
- Browser/device/IME/font-scale/accessibility validation remains pending.

**Phase 01: IN_PROGRESS — Final Audit Open. Phase 02: NOT AUTHORIZED.**


### Android Preview Build — VERIFIED

The preview-only Android module successfully passed `:app:assembleDebug` on GitHub Actions (JDK 17, Gradle 8.11.1, Android SDK 36). [View successful build run](https://github.com/itsmeferry/NawakAi/actions/runs/47465356940). APK artifact is available in that run as `nawakai-android-preview-debug`.

This is compile/package evidence only. Emulator/physical-device installation and UI/accessibility validation remain pending.


### Adaptive UI Refinement 006

- [UI Refinement 006 report](docs/reports/chatgpt-reviews/PHASE-01-UI-REFINEMENT-006.md)
- Compact Android windows use bottom navigation; Medium and Expanded windows use Navigation Rail.
- Workspace width is constrained and centered; conversation composer is docked separately from scrollable message content.
- CI run [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212) **PASSED** `:app:assembleDebug`; artifact `nawakai-android-preview-debug` is available (artifact ID `15910251476`).


### Adaptive UI Review Showcase 006

- [Open interactive responsive review](docs/showcase/adaptive-layout-006/index.html)
- [Read UI Refinement 006 report](docs/reports/chatgpt-reviews/PHASE-01-UI-REFINEMENT-006.md)
- Build passed: [GitHub Actions 47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212).

### Phase 01 Finalization & Gemini-Adapted Preview (2026-12-05)
- **Launcher Integration (`VERIFIED` CI Packaging):** Organized `assets/launcher/NawakAi-Launcher-W.zip` + compact Android ZIP, extracted **129 official resource files** into `app/src/main/res/`, linked `AndroidManifest.xml`, and enforced transparent in-app foreground rendering (`Color.Transparent`) per `PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md`.
- **Gemini-Adapted Mobile UX & Mockup 1 Parity:** Replaced compact bottom navigation with swipeable/slideable `ModalNavigationDrawer`, minimalist top header, ultra-rounded chat bubbles (`24dp`), Mockup 1 rounded step cards (`01`/`02`/`03`), and floating `28dp` pill composer.
- **Latest Verified CI Build:** [GitHub Actions 47478100329](https://github.com/itsmeferry/NawakAi/actions/runs/47478100329) passed `:app:testDebugUnitTest`, `:app:assembleDebug`, and `Upload debug APK` (`nawakai-android-preview-debug`).
- **Disposition (`PHASE-01-FINAL-AUDIT-GEMINI-002.md`):** `READY FOR OWNER PHASE 01 SIGN-OFF REVIEW` — physical Android device, TalkBack, and live browser visual validation remain `NOT TESTED`. **Phase 01: `IN_PROGRESS` · Phase 02: `NOT AUTHORIZED`.**
