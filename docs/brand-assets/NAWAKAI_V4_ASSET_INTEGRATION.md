# NawakAi v4 Brand Asset Integration

This document records the integration of the owner-provided NawakAi v4 launcher and dynamic mascot assets, supplied as the source package `NawakAi-v4-Launcher-and-Dynamic-Mascot-Pack.zip` (Android resources under its `03-android-res/`, reference Compose implementation under `04-integration-code-and-preview/`). It supersedes the earlier import guide that previously lived in `docs/roadmap/milestones.md`.

## Runtime resource mapping

The extracted, committed resources are maintained in their runtime locations:

- `app/src/main/res/mipmap-*/` — density-specific Android launcher icons.
- `app/src/main/res/mipmap-anydpi-v26/` — Android adaptive icon definitions.
- `app/src/main/res/drawable-nodpi/` — mascot artwork and monochrome/tintable layers.
- `app/src/main/res/values/` — supplied palette resources.
- `prototype/phase-1-web/public/assets/nawakai/` — web/PWA mascot and launcher assets.

The Android adaptive icon uses its supplied foreground, background, and monochrome layers. Preserve the established background token `#181818`.

## In-app mascot integration

The original integration reference `NawakAiV4DynamicMascot.kt` uses `nawakai_v4_mascot_tintable` with `BlendMode.Modulate` and animated theme color stops.

The palette defines 15 solid and gradient themes. Sky Cyan is the initial default; palette selection can be exposed later under Appearance.

## Asset preservation

- Keep committed runtime assets byte-for-byte intact unless an owner-approved asset revision is supplied.
- Do not redraw, destructively recompress, rename, or replace supplied artwork with generic imagery.
- The original ZIP was extracted into runtime resource directories and is intentionally not retained as a second copy in the repository.

## Validation gates

Before a release:
1. Confirm the Android resource inventory and adaptive icon references.
2. Build the Android app and verify density-specific launcher resources.
3. Inspect monochrome/themed icon behavior on supported Android launchers.
4. Verify web/PWA asset paths and rendered mascot variants.
5. Compare launcher and in-app mascot rendering against the approved source previews.

The presence of extracted resources in Git does not by itself prove device-level rendering or release validation; those checks must be recorded separately.
