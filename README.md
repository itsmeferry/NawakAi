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

The Android module is a local UI validation harness only. Build/runtime validation is pending; production AI/backend features remain out of scope.

## Gemini Final Audit — Owner Visual Review

- [Gemini review workspace](docs/GEMINI/README.md)
- [Gemini Final Audit prompt](docs/GEMINI/PROMPT-PHASE-01-FINAL-AUDIT-001.md)
- Expected independent report: `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`
- Expected interactive visual review: `docs/GEMINI/review/phase-01-final-review-001/index.html`

Run the prompt in Google AI Studio, then return the Gemini report and review page for independent reconciliation. Phase 01 remains open until evidence and Owner approval.


## Phase 01 Final Audit — latest status (2026-12-05)

- Gemini verdict from Owner-supplied screenshot: **NEEDS REVISION**.
- ChatGPT cross-review/remediation log: [Final Audit 001](docs/reports/chatgpt-reviews/PHASE-01-FINAL-AUDIT-CHATGPT-001.md).
- Android Compose source corrections and documentation reconciliation are committed; latest CI build must pass before APK success is claimed.
- Gemini report and interactive HTML are visible in the supplied Gemini portal screenshot but have not yet been verified in the GitHub paths under `docs/GEMINI/`.
- Official launcher integration remains blocked pending the original ZIP in the repository workspace.
- Browser/device/IME/font-scale/accessibility validation remains pending.

**Phase 01: IN_PROGRESS — Final Audit Open. Phase 02: NOT AUTHORIZED.**


### Android Preview Build — VERIFIED

The preview-only Android module successfully passed `:app:assembleDebug` on GitHub Actions (JDK 17, Gradle 8.11.1, Android SDK 36). [View successful build run](https://github.com/itsmeferry/NawakAi/actions/runs/47465356940). APK artifact is available in that run as `nawakai-android-preview-debug`.

This is compile/package evidence only. Emulator/physical-device installation and UI/accessibility validation remain pending.
