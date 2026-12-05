# NawakAi — Phase 01 Source-of-Truth Reconciliation Report 001

**Report ID:** `PHASE-01-SOURCE-OF-TRUTH-RECONCILIATION-001`  
**Phase:** `01 — Design System, UI Foundation & Final Audit`  
**Phase Status:** `IN_PROGRESS` (Phase 02 `NOT AUTHORIZED`)  
**Baseline Commit Inspected:** `2f0aa04eae8ae7bd16132d710aaf886382e6c876`  
**Date:** `2026-12-05`

---

## 1. Objective

Reconcile all findings from `PHASE-01-FINAL-AUDIT-GEMINI-001.md` (and cross-reviews in `docs/reports/chatgpt-reviews/`) against commit `2f0aa04eae8ae7bd16132d710aaf886382e6c876`, verify which contradictions were already closed versus still open, and eliminate remaining documentation and token/contrast conflicts without overwriting historical project logs.

---

## 2. Reconciliation Matrix

| Conflict Area | Pre-Audit State (`028b870`) | State at `2f0aa04` | Stage 2 Action & Rationale | Status |
|---|---|---|---|---|
| **Brand Fallback Palette (`Indigo #4B5FCB` vs `Aurora Signature`)** | `MASTER_BUILDER.md §13`, `ADR-001`, `DESIGN-SYSTEM-BASELINE.md`, `FALLBACK-PALETTE-PROPOSAL-01.md` specified Indigo Blue + Soft Violet. | Updated in `ADR-001`, `MASTER_BUILDER.md §13`, `DESIGN-SYSTEM-BASELINE.md`, `FALLBACK-PALETTE-PROPOSAL-01.md` to mark Indigo superseded by Aurora Signature (`#181622`, `#F472B6`, `#FAF5FF`, `#EC4899`). Historical references retained for traceability. `COLOR-THEME-SPEC.md` still bore `PROPOSED` status without dark onPrimary warning. | Preserved historical traceability in `FALLBACK-PALETTE-PROPOSAL-01.md`; updated `COLOR-THEME-SPEC.md` status banner and added explicit `#F9A8D4` / `#48132F` dark pairing rule. | `VERIFIED` |
| **Android Target SDK (`API 37` vs `API 36`)** | `docs/MASTER_BUILDER.md` header listed `Android 17 / API 37` while `app/build.gradle.kts` targeted `API 36`. | Already reconciled in `MASTER_BUILDER.md` header: `"API 36 for the current preview module; Android 17 / API 37 is a future revisit after SDK/device validation"`. | Confirmed parity with `app/build.gradle.kts` (`minSdk = 26`, `compileSdk = 36`, `targetSdk = 36`) and `.github/workflows/android-preview-build.yml`. | `VERIFIED` |
| **Responsive Breakpoints (`600–1023px` / `>=1024px` vs `600–839px` / `>=840px`)** | `docs/showcase/responsive-validation-003/index.html` `.audit` cards printed `600–1023 CSS px` and `1024px and above`. | Updated in `responsive-validation-003/index.html` to `600–839 CSS px` and `840px and above`, matching `RESPONSIVE-PLATFORM-RULES.md`, `design-tokens.proposal.json`, and `MainActivity.kt` `BoxWithConstraints`. | Confirmed consistency across Android Compose, `RESPONSIVE-PLATFORM-RULES.md`, and showcase `@container` rules. | `VERIFIED` |
| **Interactive Border & Primary Contrast (`1.33:1` vs `33.1:1` Claim)** | Early `responsive-validation-003` used `#E6DCE9` on `#FFFFFF` (`1.33:1` — sometimes misread/misquoted in prompt handoffs as `33.1:1`, which is impossible since max WCAG contrast is `21:1`). | `responsive-validation-003` raised `--line` to `#85768D` (`3.93:1` Light) and `#978A9E` (`5.23:1` Dark). However, new showcase `docs/showcase/adaptive-layout-006/index.html` introduced `#FFFFFF` on `--primary: #f9a8d4` (`1.97:1`) in Dark mode and `--line: #d9cedf`/`#51465a` on outline buttons (`<3:1`) plus `36px`/`38px` targets. | Documented the exact `1.33:1` vs impossible `33.1:1` clarification in `COLOR-THEME-SPEC.md` and fixed `adaptive-layout-006/index.html` to use `color: var(--onprimary)` (`#48132F`, `8.21:1`), `#85768D`/`#978A9E` interactive borders, and `44px` button minimums. | `VERIFIED` |
| **Duplicate `## 17.` Heading in `PHASE-01-DESIGN-SYSTEM.md`** | Lines 187 and 201 both numbered `## 17.`. | Still duplicated at `2f0aa04`. | Renumbered second `## 17.` (`Owner authorization addendum`) to `## 17A.` so `## 17.`, `## 18.`, and `## 19.` remain unambiguous and cross-links stay intact. | `VERIFIED` |
| **Android Module & Launcher Handoff (`LAUNCHER-PACK-INTEGRATION.md` §5–6)** | §5 previously implied no `app/` module existed or predated `ASSET-ARCHIVE-RECEIPT.md`. | `app/` module exists and compiled (`47467289212`), while `assets/launcher/NawakAi-Android-Launcher-Resources.zip` still awaits Owner upload. | Reconciled §5 and §6 in `LAUNCHER-PACK-INTEGRATION.md` to reference `NawakAi-Android-Launcher-Resources.zip` + `.github/workflows/import-launcher-assets.yml` and marked `com.nawakai.fsw` verification `[x]`. | `VERIFIED` |

---

## 3. Re-Verification of Earlier Gemini Audit (`PHASE-01-FINAL-AUDIT-GEMINI-001.md`) Against `2f0aa04`

| Finding ID | Prior Verdict (`028b870`) | Disposition at `2f0aa04` & Stage 2 |
|---|---|---|
| `GEM-01-01` (`CoverageCard` duplicate `content`) | `CRITICAL` (`VERIFIED`) | Resolved upstream in `eef5584` / `d99a8d6`; verified passing CI run `47467289212`. |
| `GEM-01-02` (`app/src/main/res/` & launcher ZIP missing) | `CRITICAL` (`BLOCKED`) | Still `BLOCKED` — awaiting Owner upload of `NawakAi-Android-Launcher-Resources.zip`. |
| `GEM-01-03` (Indigo vs Aurora docs) | `HIGH` (`VERIFIED`) | Reconciled in `ADR-001`, `MASTER_BUILDER.md`, `DESIGN-SYSTEM-BASELINE.md`, `COLOR-THEME-SPEC.md`. |
| `GEM-01-04` (`onSnackbar`, `Copy`, `AssistChip`, `ConversationPreview`, hardcoded bars) | `HIGH` (`OBSERVED`) | Upstream resolved `Copy`, `AssistChip`, `Feedback`, `draft`, and bar colors; **still remaining**: incomplete `NawakTheme` tokens, missing multi-turn history, missing dedicated Attachment preview, missing `Retry`/message overflow menu, missing `PrimaryTabRow` & `FilterChip`/`SegmentedButton`. Addressed in Stage 4. |
| `GEM-01-05` (Missing interactive components in web showcase) | `HIGH` (`VERIFIED`) | `adaptive-layout-006` still stubbed modal sheet/menu/stream/attach to status bar text only; fully resolved in Stage 5 `phase-01-final-review-002/index.html`. |
| `GEM-01-06` (`1.33:1` borders & `<44px` hit targets) | `HIGH` (`VERIFIED`) | Fixed in `003` (`#85768D`/`#978A9E`) and fixed for Dark `#FFFFFF`-on-`#F9A8D4` + `44px` in `006`; `002`/`001` preserved as historical records. |
| `GEM-01-07` (`API 37` vs `36`) | `MEDIUM` (`VERIFIED`) | Reconciled in `MASTER_BUILDER.md`. |
| `GEM-01-08` (`600–1023px` / `>=1024px` labels) | `MEDIUM` (`VERIFIED`) | Fixed in `responsive-validation-003/index.html`. |
| `GEM-01-09` (Duplicate `## 17.`, stale `LAUNCHER-PACK-INTEGRATION.md`) | `MEDIUM` (`VERIFIED`) | Fixed in Stage 2 (`## 17A.` and reconciled §5–6). |
| `GEM-01-10` (`StateGallery` scroll, `NavigationRail`, Unicode glyphs, a11y) | `MEDIUM` (`OBSERVED`) | Upstream added `verticalScroll`, Material icons, and `NavigationRail`; Stage 4 adds `enableEdgeToEdge()`, `navigationBarsPadding()`, semantic headings/live regions, and tests. |
| `GEM-01-11` (Unused imports, deprecated Gradle `kotlinOptions`, missing tests) | `LOW` (`OBSERVED`) | Stage 4 cleans unused imports, modernizes Kotlin `compilerOptions`, and adds JUnit + Compose UI tests. |

---

## 4. Files Changed in Stage 2

- `docs/phases/PHASE-01-DESIGN-SYSTEM.md` (`## 17.` duplicate fixed to `## 17A.`)
- `docs/launcher/LAUNCHER-PACK-INTEGRATION.md` (§5–6 aligned with `ASSET-ARCHIVE-RECEIPT.md` and `import-launcher-assets.yml`)
- `docs/design-system/COLOR-THEME-SPEC.md` (status updated; `#F9A8D4`/`#48132F` rule & `1.33:1` vs `33.1:1` clarification recorded)
- `docs/showcase/adaptive-layout-006/index.html` (Dark mode white-on-pink contrast fixed via `var(--onprimary)`, `--line` raised to `#85768D`/`#978A9E`, button hitboxes raised to `44px`)
- `docs/GEMINI/PHASE-01-SOURCE-OF-TRUTH-RECONCILIATION-001.md` (new report)

---

## 5. Remaining Blockers

- Official `NawakAi-Android-Launcher-Resources.zip` binary upload by Owner.
- GitHub push credentials in sandbox environment (`git push` remains local-staged until pushed by Owner/CI).
