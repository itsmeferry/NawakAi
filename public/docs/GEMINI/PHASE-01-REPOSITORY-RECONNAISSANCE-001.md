# NawakAi — Phase 01 Repository Reconnaissance Report 001

**Report ID:** `PHASE-01-REPOSITORY-RECONNAISSANCE-001`  
**Phase:** `01 — Design System, UI Foundation & Final Audit`  
**Phase Status:** `IN_PROGRESS` (Phase 02 `NOT AUTHORIZED`)  
**Repository:** `https://github.com/itsmeferry/NawakAi` (`com.nawakai.fsw`)  
**Exact Commit SHA Inspected:** `2f0aa04eae8ae7bd16132d710aaf886382e6c876`  
**Inspection Date:** `2026-12-05`

---

## 1. Objective & Scope

Execute Stage 1 (Complete Repository Reconnaissance) prior to performing any Phase 01 remediation, Android Compose completion, documentation reconciliation, or visual review packaging. This report verifies the actual repository state at commit `2f0aa04eae8ae7bd16132d710aaf886382e6c876`, compares it against the earlier Gemini audit (`028b8703acaab94724da3d713070c0234ee24a3c`), and establishes verified tool, CI, and asset boundaries.

---

## 2. Environment & Tooling Access Verification

| Capability | Status | Observed Evidence |
|---|---|---|
| GitHub read/clone access | `VERIFIED` | Cloned and fast-forwarded `https://github.com/itsmeferry/NawakAi.git` to `2f0aa04eae8ae7bd16132d710aaf886382e6c876`. |
| GitHub Actions API inspection | `VERIFIED` | Inspected run `47467289212` (`conclusion: success`, `head_sha: d99a8d6e53c37dd76448c82d8e5671cea7ebd157`, artifact ID `15910251476`). |
| GitHub remote `git push` | `BLOCKED` | `GIT_TERMINAL_PROMPT=0 git push --dry-run origin main` failed: `fatal: could not read Username for 'https://github.com': terminal prompts disabled`. No token/SSH key in container. |
| `NawakAi-Android-Launcher-Resources.zip` | `BLOCKED` | Archive is absent from repository (`assets/launcher/` does not exist) and absent from sandbox workspace. Only two Owner visual concept PNGs exist in `/public/assets/aistudio/`. |
| Local JDK / Gradle / Android SDK | `NOT TESTED` | Neither `java`, `gradle`, nor Android SDK is installed in the sandbox container. |
| Local headless browser binaries | `NOT TESTED` | Neither Chromium, Chrome, Firefox, Safari, nor Playwright is installed in the sandbox container. |

---

## 3. Current Repository Structure (`2f0aa04eae8ae7bd16132d710aaf886382e6c876`)

- **Root & Build Files:** `README.md`, `settings.gradle.kts`, `build.gradle.kts`, `gradle.properties`
- **CI Workflows (`.github/workflows/`):**
  - `android-preview-build.yml` — runs `:app:assembleDebug` on JDK 17 + Gradle 8.11.1 + Android SDK 36 (`ubuntu-latest`), uploads `nawakai-android-preview-debug`.
  - `import-launcher-assets.yml` — `workflow_dispatch` job awaiting `assets/launcher/NawakAi-Android-Launcher-Resources.zip` (SHA-256 `e0818aec91df2dd9fde94f395ab1422cbfd1c51490132bcb77e39c4f58ca9f91`, 129 files) to extract into `app/src/main/res/` and configure `AndroidManifest.xml`.
- **Android Module (`app/`):**
  - `app/README.md`
  - `app/build.gradle.kts`
  - `app/src/main/AndroidManifest.xml`
  - `app/src/main/java/com/nawakai/fsw/MainActivity.kt` (382 lines)
  - Missing directories: `app/src/main/res/`, `app/src/test/`, `app/src/androidTest/`, `gradle/wrapper/`
- **Architecture & Governance (`docs/`):**
  - `docs/MASTER_BUILDER.md`
  - `docs/phases/PHASE-01-DESIGN-SYSTEM.md`
  - `docs/decisions/ADR-001-DYNAMIC-COLOR-AND-BRAND-FALLBACK.md`
- **Design System (`docs/design-system/`):**
  - `ACCESSIBILITY-BASELINE.md`, `COLOR-THEME-SPEC.md`, `COMPONENT-INVENTORY.md`, `COMPONENT-SPECIFICATIONS.md`, `DESIGN-SYSTEM-BASELINE.md`, `design-tokens.proposal.json`, `FALLBACK-PALETTE-PROPOSAL-01.md`, `MOTION-RESPONSIVE-FOUNDATION.md`, `MOTION-TOKENS.md`, `RESPONSIVE-PLATFORM-RULES.md`, `SPACING-SHAPE-ELEVATION.md`, `TYPE-SCALE-PROPOSAL.md`, `TYPOGRAPHY-ICONOGRAPHY.md`
- **Launcher Records (`docs/launcher/`):**
  - `ASSET-ARCHIVE-RECEIPT.md`, `LAUNCHER-PACK-INTEGRATION.md`
- **Web Showcases (`docs/showcase/`):**
  - `visual-composition-001/{index.html,README.md}`
  - `component-state-002/{index.html,README.md}`
  - `responsive-validation-003/{index.html,README.md}`
  - `adaptive-layout-006/{index.html,README.md}`
- **ChatGPT Reports (`docs/reports/chatgpt-reviews/`):**
  - `PHASE-01-AURORA-COLOR-ALIGNMENT-001.md`, `PHASE-01-COMPONENT-CONTRAST-AUDIT-001.md`, `PHASE-01-COMPONENT-STATE-SHOWCASE-002.md`, `PHASE-01-FINAL-AUDIT-CHATGPT-001.md`, `PHASE-01-PLATFORM-CONSISTENCY-AUDIT-004.md`, `PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md`, `PHASE-01-RESPONSIVE-VALIDATION-003.md`, `PHASE-01-UI-REFINEMENT-005.md`, `PHASE-01-UI-REFINEMENT-006.md`, `PHASE-01-VISUAL-COMPOSITION-001.md`, `PHASE-01-WORKPACKAGE-REVIEW-001.md`
- **Gemini Workspace (`docs/GEMINI/`):**
  - `README.md`, `PROMPT-PHASE-01-FINAL-AUDIT-001.md`, `PHASE-01-FINAL-AUDIT-GEMINI-001.md` (note: `docs/GEMINI/review/phase-01-final-review-001/index.html` is NOT committed in GitHub yet).

---

## 4. Existing Implementation & Build Status

- **Android Debug Build (`VERIFIED` in GitHub Actions):**
  - Workflow: `.github/workflows/android-preview-build.yml`
  - Run ID: `47467289212` (`https://github.com/itsmeferry/NawakAi/actions/runs/47467289212`)
  - Head SHA: `d99a8d6e53c37dd76448c82d8e5671cea7ebd157`
  - Result: `SUCCESS` (`:app:assembleDebug` with Temurin JDK 17, Gradle 8.11.1, Android SDK 36 / Build Tools 36.0.0)
  - Artifact: `nawakai-android-preview-debug` (Artifact ID `15910251476`, 15,812,715 bytes, digest `sha256:f986e72d54a9e9e5d51e6fd27c72aa7a84e061ef59e0cbc289e05e843b6e8f73`)
- **Resolved Since `028b870` (`VERIFIED` by source inspection):**
  - `CoverageCard` duplicate `content` argument compile error fixed.
  - `assistantMessage` decoupled from `draft` state.
  - `Copy` writes to `LocalClipboardManager`, `AssistChip` and `Feedback` invoke `notify(...)`, and system bar colors follow `scheme.background`.
  - Material icons (`Home`, `ChatBubbleOutline`, `Tune`), `StateGallery` `verticalScroll`, `NavigationBar` (`<600dp`), `NavigationRail` (`>=600dp`), constrained workspace (`900dp` Medium / `1120dp` Expanded), and `imePadding()` added.
  - `ADR-001`, `MASTER_BUILDER.md` header/§13, `DESIGN-SYSTEM-BASELINE.md`, `FALLBACK-PALETTE-PROPOSAL-01.md`, and `responsive-validation-003/index.html` updated to Aurora Signature, API 36, `600–839` / `>=840` labels, and `#85768D`/`#978A9E` `--line` borders.

---

## 5. Current Build Configuration (`app/build.gradle.kts` & Root Gradle)

- `namespace` & `applicationId`: `com.nawakai.fsw`
- `versionCode = 1`, `versionName = "0.1.0-beta"`
- `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36`
- AGP `8.10.1`, Kotlin `2.0.21`, Compose Compiler plugin `2.0.21`, Compose BOM `2025.01.00`, Gradle `8.11.1`, Java 17.
- Test dependencies declared (`junit:4.13.2`, `androidx.test.ext:junit:1.2.1`, `espresso-core:3.6.1`, `ui-test-junit4`), but **no test files exist**.

---

## 6. Approved Design-System Decisions

- **Primary Android Strategy:** System Dynamic Color on Android 12+ (`API 31+`) when enabled (`ADR-001`).
- **Deterministic Brand Fallback:** Aurora Signature (#01): Aurora Ink `#181622`, Aurora Pink `#F472B6` (decorative only where <3:1), Aurora Pearl `#FAF5FF`, Aurora Rose `#EC4899`, Supporting Violet Light `#7541A8` / Dark `#D7B8F4`, Supporting Sky `#61C6FC`.
- **Verified Semantic Pairings (`design-tokens.proposal.json`):** Light Primary `#B83280` / `#FFFFFF` (`5.52:1`), Dark Primary `#F9A8D4` / `#48132F` (`8.21:1`), Light Outline `#85768D` (`3.93:1`), Dark Outline `#978A9E` (`5.23:1`).
- **Responsive Classes:** Compact `<600`, Medium `600–839`, Expanded `>=840`.

---

## 7. Known Defects, Missing Components, Missing Tests & Conflicting Docs

### A. Remaining Android Defects & Gaps (`MainActivity.kt`)
1. **Incomplete `NawakTheme` ColorScheme:** Light/dark fallback schemes only populate 9 fields, omitting `surfaceVariant`, `onSurfaceVariant`, `outline`, `outlineVariant`, `secondaryContainer`, `onSecondaryContainer`, `tertiary*`, `error*`, and `surfaceContainer*`. Light `surface` uses `Color.White` instead of `AuroraPearl` (`#FAF5FF`) + `surfaceContainerLowest = Color.White`.
2. **Missing Material 3 Interactive Components:**
   - No real `PrimaryTabRow` / `SecondaryTabRow` tabs (`ComponentGallery` still displays stale text telling users to use top tabs that were removed).
   - No `FilterChip` or `SingleChoiceSegmentedButtonRow` (including theme-mode selector for System/Light/Dark/Dynamic).
   - No `LinearProgressIndicator` (only `CircularProgressIndicator`).
   - `Attachment` button in `ConversationPreview` opens the `About` `AlertDialog` instead of a dedicated attachment placeholder preview chip/sheet.
   - `ConversationPreview` shows only a single static assistant bubble—missing User message bubble, message metadata/timestamps, scrollable multi-turn `LazyColumn`, working simulated Send -> User bubble + Streaming Assistant reply, `Retry`, and per-message `More actions` `DropdownMenu`.
   - `StateGallery` lacks standalone `Empty`, `Loading` (progress + skeleton), `Error`, and `Offline` interactive preview fidelity when both switches are off or tested together.
   - No `enableEdgeToEdge()`, `navigationBarsPadding()` on bottom sheet, `BackHandler` dismissal polish, or explicit accessibility `heading()` / `liveRegion` semantics.
   - Unused imports (`ArrowBack`, `Dialog`, `DialogProperties`, `sp`) and deprecated `kotlinOptions` syntax in `app/build.gradle.kts`.

### B. Remaining Web Showcase Defects (`2f0aa04`)
1. **`docs/showcase/adaptive-layout-006/index.html`:**
   - **High WCAG Contrast Failure in Dark Mode:** `.device.dark` sets `--primary: #f9a8d4` while `.action`, `.send`, `.rail .mark`, and `.hero .mark` hardcode `color: white` (`#FFFFFF` on `#F9A8D4` = `1.97:1` — fails 4.5:1 text & 3:1 UI targets!).
   - **Stubbed Interactions:** Clicking `Open bottom sheet`, `Open menu`, `Start streaming`, `Add attachment`, or `Send feedback` only updates the bottom status line without opening a sheet, menu, dialog, attachment chip, or simulated stream. `#send` has no click handler.
   - **Low-Contrast Borders & Small Hitboxes:** Uses `--line: #d9cedf` / `#51465a` on outline buttons and `36px`/`38px` icon/send buttons (`<44px`).
2. **`docs/showcase/responsive-validation-003/index.html` & `visual-composition-001/index.html`:**
   - Non-semantic `<div class="nav">` items and static `<span>Message NawakAi…</span>` composer remain in historical showcases.

### C. Missing Tests
- `app/src/test/` is empty/non-existent (0 unit tests).
- `app/src/androidTest/` is empty/non-existent (0 Compose UI instrumentation tests).

### D. Remaining Documentation Conflicts
- `docs/phases/PHASE-01-DESIGN-SYSTEM.md`: duplicate `## 17.` section numbers (lines 187 and 201).
- `docs/launcher/LAUNCHER-PACK-INTEGRATION.md` §5–6: stale phrasing before `.github/workflows/import-launcher-assets.yml` and `ASSET-ARCHIVE-RECEIPT.md` handoff (`NawakAi-Android-Launcher-Resources.zip`).
- `docs/design-system/COLOR-THEME-SPEC.md`: header still reads `PROPOSED` even after `ADR-001` acceptance of Aurora Signature, and does not yet link `adaptive-layout-006` contrast regression check.
- `docs/GEMINI/README.md` & `docs/GEMINI/PHASE-01-FINAL-AUDIT-GEMINI-001.md`: historical Gemini `001` artifacts predate `d99a8d6` / `2f0aa04` and interactive HTML `001` was not committed to GitHub.

---

## 8. Required Remediation Plan (Stages 2–8)

1. **Stage 2:** Reconcile `PHASE-01-DESIGN-SYSTEM.md` duplicate `## 17.`, `LAUNCHER-PACK-INTEGRATION.md`, `COLOR-THEME-SPEC.md`, and border contrast clarifications (`1.33:1` pre-remediation vs `#85768D` `3.93:1` / `#978A9E` `5.23:1`, fixing `adaptive-layout-006` dark white-on-pink contrast); publish `PHASE-01-SOURCE-OF-TRUTH-RECONCILIATION-001.md`.
2. **Stage 3:** Document official launcher `BLOCKED` gate (`NawakAi-Android-Launcher-Resources.zip` missing), verify import workflow & SHA-256 spec, embed Owner concept PNGs in preview page, and publish `LAUNCHER-ASSET-INTEGRATION-001.md`.
3. **Stage 4:** Upgrade `MainActivity.kt` with full `design-tokens.proposal.json` scheme, theme-mode segmented control (`System`/`Light`/`Dark`/`Dynamic`), complete 17+ component inventory, multi-turn local preview conversation + streaming + attachment placeholder + message actions, edge-to-edge + a11y semantics, plus JUnit + Compose UI tests; publish `PHASE-01-ANDROID-IMPLEMENTATION-001.md` and `PHASE-01-COMPONENT-COVERAGE-001.md`.
4. **Stage 5:** Build `docs/GEMINI/review/phase-01-final-review-002/index.html` (+ `README.md` + `assets/`) with interactive Phone/Tablet/Expanded + Side-by-Side + Light/Dark + Font Scale + Reduced Motion + IME + Launcher preview.
5. **Stage 6–8:** Run all local HTML/JS/WCAG/TypeScript/Vite checks, record `NOT TESTED` / `BLOCKED` boundaries honestly in `PHASE-01-CROSS-PLATFORM-VALIDATION-001.md` and `PHASE-01-FINAL-AUDIT-GEMINI-002.md`, update `docs/GEMINI/README.md`, and export a verifiable local git commit & patch/bundle for Owner push to GitHub.
