# Changelog

All notable changes to NawakAi are documented in this file.

The project is under active development. Until the first public release is formally declared, changes are tracked under **Unreleased**. Dates refer to repository activity, not necessarily public release dates.

The format follows the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Expanded the repository overview with the product vision, tagline, three core experiences, agent orchestration, Skills, architecture, development status, roadmap, and collaboration guidance.
- Added detailed end-to-end workflows for NawakAi routing, NawakNgobrol, NawakStudio, NawakVoice, approval gates, and task lifecycle/status transparency.
- Added a brand story explaining **Nawak** as the Malang *Boso Walikan* form of **kawan** (friend/companion), and its meaning as the identity behind NawakAi.
- Added PWA manifest and install icon assets for 192×192, 512×512, and maskable 512×512 variants.
- Added a Workbox-backed service-worker/PWA setup to the web prototype.
- Added a web PWA install experience and related install-state handling.
- Added Android application foundation using Kotlin and Jetpack Compose.
- Added web prototype foundation for the NawakAi workspace.

### Changed
- Updated the product shell and visual system toward Android 17 / Material 3 Expressive with semantic theme tokens.
- Added five palette families with light/dark variants and theme persistence/pre-paint hydration.
- Expanded Settings with theme preview and grouped icon choices.
- Refined NawakNgobrol composer behavior, mobile header layout, Studio brief navigation, and NawakVoice orb responsiveness.
- Removed bottom navigation in favor of the app-drawer-centered navigation model, consistent with the owner's product decision.
- Updated web build dependency alignment for Vite 8 compatibility.

### Fixed
- Addressed the web preview's PWA installability configuration gap by adding the manifest, icon references, and service-worker setup.
- Improved mobile composer attachment-menu positioning and prevented the header title from clipping on narrow layouts.

### Documentation
- Added and maintained the Master Builder, product vision, navigation map, onboarding workflow, architecture/security notes, roadmap, and phase handoff/review documents.
- Recorded the PWA installability investigation, implementation, and verification evidence in the Phase 1 review document.

## Release policy

- No semantic version or public release is declared yet.
- A release entry will be added when the owner approves a version and its verified artifacts.
- Features that are only represented by UI, mock data, or architecture documents must not be described as production-ready.
