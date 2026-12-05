# NawakAi Android Preview Module

This is a **Phase 01 UI validation shell**, not the production assistant runtime.

## Open in Android Studio

1. Clone or download the repository.
2. Open the repository root (the folder containing `settings.gradle.kts`).
3. Use JDK 17.
4. Install Android SDK Platform 36 and the matching build tools when prompted.
5. Let Gradle sync, then run the `app` configuration on an emulator or connected Android device.

Project coordinates:
- Namespace / application ID: `com.nawakai.fsw`
- Version: `0.1.0-beta` (versionCode 1)
- Minimum SDK: 26
- Compile / target SDK: 36
- UI: Kotlin + Jetpack Compose + Material 3

## What is implemented

- Aurora Signature fallback theme and Android Dynamic Color on Android 12+.
- Component gallery, tabs, overflow menu, modal bottom sheet.
- Conversation preview with simulated streaming and local composer.
- Attachment affordance placeholder.
- Message action placeholders.
- Empty, error, offline, and loading/skeleton states.

All interactions are local demonstrations. No Gemini, Firebase, account, persistence, upload, or Skills execution is connected.

## Known limitations

- **Verified build:** GitHub Actions run [47465356940](https://github.com/itsmeferry/NawakAi/actions/runs/47465356940) passed `:app:assembleDebug` with JDK 17, Gradle 8.11.1, and Android SDK 36. It uploaded the `nawakai-android-preview-debug` artifact. This proves compilation and packaging only; installation and runtime/device validation remain pending.
- The official Owner-supplied launcher pack is not yet present in the repository workspace; no replacement artwork is being created. Until the original pack is copied and verified, the app uses the platform default icon.
- This module is a preview harness. It does not constitute production navigation, data architecture, or Phase 02 implementation.
- Physical device, keyboard/IME, font scale, screen reader, and OEM launcher validation must be recorded separately.


## CI build

A GitHub Actions workflow at `.github/workflows/android-preview-build.yml` builds `:app:assembleDebug` on Android-module changes and uploads the debug APK as a workflow artifact. Check the repository Actions tab for the actual run result; source availability alone is not a build pass.
