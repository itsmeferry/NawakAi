# NawakAi — Master Builder

> **Status dokumen (2026-12-27):** blueprint produk historis dari fase fondasi. NawakAi sudah jauh melewati Phase 1/mock data — status nyata **v0.12.0-rc / Build 133** (siklus RC 0.12), capaian terverifikasi di [docs/roadmap/milestones.md](roadmap/milestones.md), sisa pekerjaan di [docs/roadmap/NEXT-FOCUS-BACKLOG.md](roadmap/NEXT-FOCUS-BACKLOG.md), aturan versi di [VERSIONING.md](../VERSIONING.md). Bagian milestone P0–P7 dan "First implementation instruction" di bawah adalah catatan sejarah rencana awal, **bukan instruksi aktif**; guardrail Parity Lock (§13) tetap berlaku.

**Product:** NawakAi — Unified AI Workspace  
**Android application ID:** `com.nawakai.fsw`  
**Experiences:** NawakNgobrol · NawakStudio · NawakVoice  
**Approach:** Greenfield rebuild; Android-first; Material 3 Expressive.

## 1. Product vision

NawakAi unifies everyday AI assistance, advanced project creation, and natural voice control in one Android application. Users express an outcome in text or voice; an orchestrator selects the appropriate execution environment and specialist agents.

### NawakNgobrol — everyday assistant
General conversation, writing, translation, brainstorming, research, image understanding/generation where configured, document analysis, PDF and other file creation, and lightweight coding. Includes conversation history, search, pin/archive/rename/export/delete, attachments, citations and artifact cards.

### NawakStudio — creation workspace
A project-oriented environment for Android APK/AAB, websites, games and multi-file software work. Includes project creation, file tree, editor, preview, logs, terminal/task output, build/test pipeline, artifact history, GitHub integration and rollback. Heavy builds run in isolated remote workspaces; the Android app is the control surface, not an unrestricted code execution host.

### NawakVoice — universal voice companion
Realtime voice interaction with transcript, speech recognition/synthesis, interruption, task progress, and commands to start/monitor/pause/resume/cancel work. Voice routes light work to Ngobrol and complex work to Studio. Push-to-talk is the default; background microphone/wake behavior is opt-in and permission-gated.

## 2. Smart routing

1. Receive typed or spoken intent.
2. Extract goal, constraints, output format, risk and missing information.
3. Estimate complexity and required capabilities.
4. Route conversation/content/file tasks to Ngobrol.
5. Route project creation, multi-file code, builds, tests and debugging to Studio.
6. If ambiguous, ask one concise question or show a destination choice.
7. Preserve one task ID and shared context across handoffs.
8. Show progress, outputs, approvals, retry and cancel controls.

Users can override routing: “kerjakan di Studio” or “cukup jawab di chat”.

Task states: `draft → planned → awaiting_approval → queued → running → needs_input → validating → completed`; terminal alternatives: `failed`, `cancelled`, `expired`.

## 3. Agent architecture

A deterministic orchestrator controls specialist agents with scoped tools and budgets:
- Intent & Routing
- Planner
- Conversation
- Research
- Creative
- File
- Developer
- Android Specialist
- Web Specialist
- Game Specialist
- QA & Test
- Security
- Voice
- Memory
- GitHub

Every run declares task/workspace IDs, goal, input references, allowed tools, output schema, timeout/budget, retries and approval requirements. Agent outputs include status, summary, outputs, evidence, warnings and next action. QA independently validates generated artifacts. Serialize conflicting edits and external side effects.

## 4. Skills

Initial skills: writing, PDF/document, spreadsheet, image generation/editing, image/document analysis, web research, translation, meeting notes, study, coding, Android builder, website builder, game builder, debug/test, GitHub assistant and productivity. Each skill is versioned and defines input schema, destination, permissions, tools, safety level and output types.

## 5. Onboarding workflow

1. Welcome and product explanation.
2. Account sign-in/create; guest mode only if supported securely.
3. Language follows Android system language, with manual override and English fallback.
4. Optional personalization and use-case selection.
5. Explain model/provider setup and capability availability.
6. Explain microphone permission before requesting it.
7. Explain cloud Studio workspaces, resource use and retention.
8. Explain opt-in memory, review/edit/disable/delete.
9. Contextual notification preference and permission.
10. Quick tour of Ngobrol, Studio, Voice and drawer.
11. Land on Ngobrol home; show optional sample prompt.

Onboarding should be skippable wherever possible; request permissions just in time.

## 6. Navigation and UI

Three primary destinations: Ngobrol, Studio, Voice. Provide a ChatGPT-inspired functional drawer (do not copy proprietary artwork): New Chat, Search, Ngobrol, Studio, Voice, Skills, Projects, recent/pinned conversations, saved files, Agents, Settings, Help and Account.

Chat UI: user messages in right-aligned blue rounded bubbles; assistant responses flow freely without one oversized enclosing bubble. Support Markdown, code, tables, citations, math, streaming, stop/retry and artifact cards. Floating pill composer includes attachment, skills/tools, send and voice.

Voice orb follows the supplied reference: luminous organic cyan/blue/purple/pink/mint gradients on deep navy with subtle glow and thin circular boundary. States: idle, listening, thinking, speaking, executing, needs approval and error. Include reduced-motion/static fallback and accessible labels.

Settings: Account, Appearance, Language, Models & Providers, Voice, Agents & Skills, Memory, Notifications, Privacy & Security, Storage, Studio & Build Environment, GitHub & Integrations, Data Export/Delete, About. Use Material 3 Expressive, dynamic color, light/dark/system, search, grouped cards and adaptive layouts.

## 7. Technical architecture

**Android:** Kotlin, Jetpack Compose, Material 3 Expressive, MVVM/UDF, Coroutines/Flow, Room, DataStore, Android Keystore, WorkManager.

**Backend:** authenticated API gateway, orchestrator, model gateway, realtime voice gateway, job queue, isolated Studio workers, object storage, relational database, vector retrieval for opt-in memory, logs/traces/metrics/cost controls.

**Logical flow:** Android → API Gateway → Auth/Policy → Orchestrator → Model Gateway / Skill Runtime / Tool Gateway. Studio jobs go through queue → isolated worker → build/test/scan → artifact store. Voice audio goes through realtime gateway → Voice Agent → Orchestrator.

Use capability-aware model routing for fast chat, reasoning/planning, multimodal, image and speech. Keep provider secrets server-side or in a secure vault; never embed secrets in APK/client code.

## 8. Security and privacy

Isolate workspaces per user/project/task; use short-lived scoped tokens, network egress controls, quotas and audit logs. Validate uploads and archive paths. Scan dependencies and artifacts. Require confirmation for publish, deploy, commit/push, deletion, paid operations and external account changes. Conversation history is distinct from opt-in durable memory. Provide inspect/edit/disable/delete, export, retention controls and account deletion. Do not train external models on private files without separate consent.

## 9. End-to-end workflows

- **Chat:** classify → assemble context → model → stream → render → save.
- **PDF:** collect required details → draft → render → validate file/pages → artifact card → export.
- **Image:** policy check → capability selection → generate → store → preview/share.
- **APK:** clarify requirements → Studio project → plan → isolated workspace → generate → static checks → Gradle build → tests → security scan → APK artifact + logs.
- **Website/game:** scope → project → implement → lint/typecheck/tests/playable preview → security/accessibility checks → package; deploy only after approval.
- **Voice:** speech/transcript → intent/router → Ngobrol or Studio → task status/approval → result → spoken summary.
- **Failure:** preserve workspace → explain cause → safe retry/targeted fix; prevent duplicate side effects.

## 10. Repository strategy

Do not delete or mass-move existing files until a reversible migration plan is reviewed. Keep old commits/branches. Use a dedicated rebuild branch and review via PR. Proposed structure:

```
docs/product/
docs/architecture/
docs/workflows/
docs/decisions/
assets/brand/nawakai-v4/
android/
backend/
workers/
contracts/api/
contracts/events/
contracts/agents/
tests/contracts/
tests/integration/
tests/evaluations/
.github/workflows/
```

Do not create empty modules solely to match the tree; add them when contracts and owners are defined.

## 11. Milestones and gates — historis (P0–P7 fondasi selesai; lihat milestones.md)

- **P0 Repository audit:** inventory branches, build system, workflows, release state and data risks; preserve recovery path.
- **P1 UI foundation:** onboarding, drawer, Ngobrol, Studio shell, Voice states, bottom navigation and settings using mock data.
- **P2 Backend:** auth, consent, conversations, attachments, projects, task APIs, model gateway and usage.
- **P3 Ngobrol:** streaming chat, files, PDF, configured image/search capabilities.
- **P4 Studio:** isolated workspaces, project tree, artifact store, one validated build vertical slice.
- **P5 Voice:** streaming audio, transcript, interruption and routing.
- **P6 Agents/Skills:** registry, contracts, QA, memory and evaluations.
- **P7 Integrations/release:** GitHub, notifications, export/deletion, security, CI/CD and signed release.

A phase is complete only when acceptance criteria and tests pass and the owner approves evidence. Code generation alone is not completion.

## 12. First implementation instruction — historis, jangan dijalankan ulang

Audit repository structure, build system, branches, CI, releases, application ID and data risks before editing. Treat this document as product source of truth. Preserve original NawakAi v4 assets unchanged under `assets/brand/nawakai-v4/`. Provide gap analysis and reversible migration plan. Stop before deleting/replacing/mass-moving source, changing package identity, provisioning paid services, creating production databases, adding secrets or deploying.

After owner approval, implement **Phase 1 only** as a polished native Android UI prototype with mock data. Do not claim live LLM, voice, build or agent capability until integrations work. Supply build/test results and screenshots for review.

## 13. Web/Preview/APK 100% Parity Lock (Permanent Guardrail)

Seluruh perubahan UI/UX pada **NawakAi** wajib menjamin kesamaan visual dan perilaku 100% antara Google AI Studio Preview, Web/PWA, dan Android APK Release. Aturan berikut dikunci permanen dan divalidasi otomatis oleh `.github/workflows/android-ci.yml`:

1. **Android WebView Normalization (`app/src/main/java/com/nawakai/fsw/MainActivity.kt`):**
   - `isVerticalScrollBarEnabled = false` dan `isHorizontalScrollBarEnabled = false` serta `overScrollMode = View.OVER_SCROLL_NEVER` wajib aktif agar scrollbar native Android maupun efek stretch/glow tidak merusak tata letak CSS.
   - `textZoom = 100`, `setSupportZoom(false)`, `builtInZoomControls = false`, `displayZoomControls = false` mengunci skala font & viewport 1:1 terhadap perangkat.
   - Pada Android 13+ (`Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU`), `isAlgorithmicDarkeningAllowed = false` wajib aktif agar sistem operasi tidak menimpa token warna Material You / tema NawakAi.
2. **CSS Viewport & Scrollbar Parity (`web/src/index.css`):**
   - `html, body` mengunci `overscroll-behavior: none;` dan `-webkit-tap-highlight-color: transparent;`.
   - Aturan global `scrollbar-width: none; -ms-overflow-style: none;` dan `*::-webkit-scrollbar { width: 0; height: 0; display: none; }` wajib dipertahankan tanpa menghapus fungsionalitas gulir.
3. **Service Worker Isolation (`web/src/main.tsx`):**
   - Pendaftaran `initSilentAutoUpdateSW()` wajib dibungkus `if (Capacitor.isNativePlatform()) { ... } else { initSilentAutoUpdateSW(); }`.
   - Pada APK Capacitor (`isNativePlatform() === true`), Service Worker PWA dilarang didaftarkan dan seluruh registrasi lama di-unregister agar APK selalu memuat aset lokal bundel terbaru tanpa terjebak cache lama.
