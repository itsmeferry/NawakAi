# NawakAi Android Preview Module

This is a **Phase 01 UI validation shell**, not the production assistant runtime.

## Open in Android Studio

1. Clone or download the repository.
2. Open the repository root (the folder containing `settings.gradle.kts`).
3. Use JDK 17.
4. Install Android SDK Platform 36 and Build Tools 36.0.0 when prompted.
5. Let Gradle sync, then run the `app` configuration on an emulator or connected Android device.

Project coordinates:
- Namespace / application ID: `com.nawakai.fsw`
- Version: `0.1.0-beta` (`versionCode = 1`)
- Minimum SDK: `26`
- Compile / target SDK: `36`
- UI: Kotlin + Jetpack Compose + Material 3

## What is implemented (Stage 4 refinement)

- Complete Aurora Signature semantic `ColorScheme` (`design-tokens.proposal.json`) + Android 12+ Dynamic Color + in-app `System / Light / Dark / Dynamic` preview mode selector (`NawakTheme.kt`).
- Adaptive `BoxWithConstraints` layout: `NavigationBar` (`< 600dp`), `NavigationRail` (`600–839dp`, `>= 840dp`), width-constrained workspaces (`900dp` / `1120dp`), and edge-to-edge IME/navigation-bar insets.
- Multi-turn local preview `ConversationWorkspace` with User & Assistant bubbles, metadata timestamps, `Copy`, `Retry`, `ThumbUp`/`ThumbDown` feedback, `More actions` overflow menu, coroutine streaming simulation + `Stop`, multiline composer, and dedicated `Attachment placeholder` dialog + removable `InputChip`.
- Organized `PrimaryTabRow`, `FilterChip`, `SingleChoiceSegmentedButtonRow`, `ModalBottomSheet`, `DropdownMenu`, `AlertDialog`, `SnackbarHost`, `LinearProgressIndicator` & `CircularProgressIndicator`, and `Empty / Loading / Error / Offline` system states.
- Unit tests (`src/test/java/com/nawakai/fsw/NawakPreviewLogicTest.kt`) and Compose UI instrumentation tests (`src/androidTest/java/com/nawakai/fsw/NawakAiComposeUiTest.kt`).

All interactions are local demonstrations. No Gemini, Firebase, account, persistence, upload, or Skills execution is connected.

## Known limitations & build status

- **Prior upstream CI build:** GitHub Actions run [47467289212](https://github.com/itsmeferry/NawakAi/actions/runs/47467289212) passed `:app:assembleDebug` on commit `d99a8d6e53c37dd76448c82d8e5671cea7ebd157` (`nawakai-android-preview-debug`).
- **Stage 4 updated Kotlin/test files:** **IMPLEMENTED BUT NOT VERIFIED** in the Gemini sandbox (no JDK 17, Gradle, or Android SDK installed locally). Must be compiled via CI or Android Studio (`gradle --no-daemon :app:assembleDebug :app:testDebugUnitTest`).
- **Launcher integration:** **BLOCKED** pending Owner upload of `assets/launcher/NawakAi-Android-Launcher-Resources.zip`. No substitute launcher artwork has been added.
