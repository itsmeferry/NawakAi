> **ARSIP HISTORIS** — Kontrak kepemilikan kerja fase fondasi (Desember 2026). Pembagian peran dan aturan kolaborasi yang masih berlaku diringkas di README bagian "Kolaborasi & kontribusi"; dokumen ini disimpan sebagai rujukan sejarah.

# Phase 1 — Work Ownership & Collaboration Contract

**Project:** NawakAi  
**Repository:** `itsmeferry/NawakAi`  
**Coordination rule:** Google AI Studio and ChatGPT are working as separate contributors. They must not duplicate each other's implementation work.

## 1. Google AI Studio — implementation owner

Google AI Studio owns the Phase 1 product implementation and visual prototype, including:

- Native Android UI implementation using Kotlin and Jetpack Compose.
- Onboarding and first-run experience.
- Main navigation, app drawer, chat interface and bottom navigation.
- NawakNgobrol, NawakStudio, NawakVoice and Skills user-facing screens and interactions.
- Android 17 / Material 3 Expressive visual system and Settings UI.
- Live Preview / emulator validation of the screens and flows it implements.
- Reporting implemented features, known limitations, changed files and preview evidence.

Google AI Studio should work on its designated branch (recommended: `ai-studio/phase-1-prototype`) and synchronize through GitHub commits or pull requests. It should not silently overwrite ChatGPT-owned coordination or CI changes.

## 2. ChatGPT — architecture, repository coordination and quality gate

ChatGPT owns only the supporting engineering and coordination tasks that complement the AI Studio implementation:

- Maintain the agreed product architecture, phase plan, acceptance criteria and ownership notes.
- Maintain repository hygiene and coordination documentation.
- Maintain and troubleshoot Android CI / build automation, including APK artifact publishing.
- Review AI Studio commits and pull requests for consistency with the approved specification.
- Audit build logs, Kotlin/Gradle integration issues and regressions; propose or implement narrowly scoped fixes when needed.
- Review integration boundaries and document blockers, risks and decisions for the owner.
- Help coordinate handoff between AI Studio, GitHub and the owner.

ChatGPT must **not independently build or redesign the user-facing screens, duplicate Compose UI work, or invent parallel product features** while Google AI Studio owns those tasks.

## 3. Owner — approval authority

The owner makes final product and release decisions:

- Approves scope, UX direction and acceptance criteria.
- Reviews Google AI Studio Live Preview and the resulting implementation.
- Approves pull-request merges and any change that affects the protected production branch.
- Supplies credentials, API keys and external service approvals when required.

No merge to `main`, production deployment, paid service activation or external account mutation without explicit owner approval.

## 4. Shared source of truth and handoff protocol

1. GitHub is the shared record for source code, commits, issues, pull requests, CI results and decisions.
2. Google AI Studio records what it changed, the branch/commit, completed flows, known gaps and Live Preview observations.
3. ChatGPT reviews the exact commit/PR and records findings as review comments or focused follow-up commits.
4. Contributors should avoid editing the same files concurrently. If overlap is unavoidable, agree on the owner of the file before editing.
5. Pull changes through GitHub synchronization; do not assume the other contributor sees unsaved workspace changes.
6. A successful CI build proves the configured build task passed; it does not by itself prove the UX, backend integrations or product acceptance are complete.
7. Keep the owner informed with concise status, evidence and the next approval needed.

## 5. Current Phase 1 boundary

**Current CI baseline:** Android CI #41 succeeded for commit `dc2ca299b2040f8858134866c38274d5f916da64`, including the `Assemble debug APK` and `Upload debug APK` steps. The `NawakAi-debug-apk` artifact was published.

This is a build-pipeline checkpoint only. It is not a claim that Phase 1 product UI or all features are complete.

- Android CI #41: https://github.com/itsmeferry/NawakAi/actions/runs/48345415852
- Successful commit: https://github.com/itsmeferry/NawakAi/commit/dc2ca299b2040f8858134866c38274d5f916da64

## 6. Change discipline

Before making a change, the contributor should identify whether it belongs to its ownership area. If not, leave the implementation untouched and create a review note or handoff request for the responsible contributor. The owner can reassign work explicitly at any time.
