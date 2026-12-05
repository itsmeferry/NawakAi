# Phase 01 — UI Refinement 006: Adaptive Layout & Chat Workspace

**Date:** 2026-12-05  
**Scope:** Android Compose adaptive navigation, constrained workspace, and keyboard-aware conversation composer  
**Phase status:** IN_PROGRESS — Phase 02 not authorized

## 1. Owner direction

Continue from UI Refinement 005. The next UI pass focuses on adapting the same task structure to available window width rather than forcing one phone layout onto tablets and desktop-sized windows.

## 2. Changes committed

File: `app/src/main/java/com/nawakai/fsw/MainActivity.kt`

- Added width-driven layout classes using Compose `BoxWithConstraints`:
  - Compact: <600dp.
  - Medium: 600–839dp.
  - Expanded: >=840dp.
- Compact uses bottom navigation.
- Medium and Expanded use a Navigation Rail, avoiding duplicate bottom navigation.
- Workspace content is centered and constrained to a maximum width (900dp Medium; 1120dp Expanded).
- Header exposes the active adaptive class for visual inspection during preview.
- Conversation view now separates scrollable message history from a docked composer surface.
- Composer supports one-to-five lines and remains outside the message scroll region.
- Send demo action is disabled while the draft is blank; non-empty sends are explicitly local-only and only simulate a state change.
- Preserved local-only semantics for AI, account, file upload, and network actions.

## 3. Explicit non-goals

- No Gemini/API integration.
- No persistence, account system, or real attachment upload.
- No final desktop application or web/PWA implementation.
- No claim of verified runtime behavior from source inspection alone.

## 4. Build verification

Commit: `d99a8d6e53c37dd76448c82d8e5671cea7ebd157`.

GitHub Actions run [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212) was triggered by the adaptive layout commit. Its result must be checked before this refinement can be marked build-verified.

## 5. Required review matrix

| Window width | Expected navigation | Required review |
|---|---|---|
| 360–430dp | Bottom navigation | Thumb reach, compact header, composer above IME |
| 600–839dp | Navigation Rail | Content width, rail spacing, keyboard-open state |
| >=840dp | Navigation Rail + constrained workspace | Reading measure, balanced whitespace, landscape |
| Large font | Navigation pattern remains usable | No clipped labels/actions, no horizontal overflow |
| Dark / Dynamic Color | Active system scheme | Status/navigation bar contrast and surfaces |

## 6. Known remaining gaps

- Runtime screenshots from actual Android phone and tablet are still required.
- Window size class behavior must be checked in split-screen, freeform/resizable windows, and landscape.
- Keyboard/IME, 200% font scaling, TalkBack, and predictive-back checks are pending.
- Desktop is represented by an Expanded Android window class; it is not yet a native desktop or browser implementation.
- Official launcher resource ZIP still requires a one-time upload to `assets/launcher/NawakAi-Android-Launcher-Resources.zip` in GitHub before the import workflow can commit the original resources into `app/src/main/res/`.

## 7. Current disposition

**UI Refinement 006: SOURCE COMMITTED — CI PENDING.**  
**Phase 01: IN_PROGRESS. Phase 02: NOT AUTHORIZED.**


## 8. Build verification — PASSED

The adaptive UI source commit `d99a8d6e53c37dd76448c82d8e5671cea7ebd157` passed GitHub Actions run [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212).

- `:app:assembleDebug`: PASSED.
- APK artifact: `nawakai-android-preview-debug`.
- Artifact ID: `15910251476`.
- Artifact SHA-256: `f986e72d54a9e9e5d51e6fd27c72aa7a84e061ef59e0cbc289e05e843b6e8f73`.

This confirms compilation and APK packaging only. It does not confirm runtime rendering or device accessibility behavior.
