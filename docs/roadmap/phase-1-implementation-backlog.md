> **ARSIP HISTORIS** — Dokumen ini adalah catatan backlog fondasi UI yang sudah **selesai di v0.10.13-beta / Build 30** dan tidak lagi diperbarui. Status capaian terkini ada di [milestones.md](milestones.md) dan sisa pekerjaan di [NEXT-FOCUS-BACKLOG.md](NEXT-FOCUS-BACKLOG.md). File ini akan dipindah ke arsip pada langkah perapihan berikutnya.

# Phase 1.1 — Functional UI Foundation Backlog

**Branch:** `main` (merged from foundation work)  
**Status:** Completed (`v0.10.13-beta` / Build `30`)  
**Scope:** Hybrid Web + Capacitor Android UI foundation, local gateway/routing & CI/CD. Backend produksi & remote worker dipisahkan ke [`NEXT-FOCUS-BACKLOG.md`](NEXT-FOCUS-BACKLOG.md).

## Delivered in Phase 1 – v0.10.13-beta

- Android CI green on `main` (`.github/workflows/android-ci.yml`) with `VERSIONING.md` & `Parity Lock` verification gates.
- Preserved the owner-provided v4 launcher/mascot ZIP at `assets/source/`.
- Implemented full local/gateway routing (`intentRouter.ts`, `workflowRouter.ts`, `omnirouteService.ts`) connecting **NawakNgobrol**, **NawakStudio**, and **NawakVoice** under shared conversation/task state (`AppContext.tsx` + `idbStore.ts`).

## Completion Checklist

### P1.1 — UI interaction completion
- [x] Make onboarding choices persistent (language, display name, memory consent).
- [x] Add real navigation actions to all drawer entries and suggestion cards.
- [x] Replace hard-coded recent chats with local conversation storage (`localStorage` + `IndexedDB`).
- [x] Add conversation rename, pin, archive, export and delete flows (including multi-select batch delete).
- [x] Add attachment picker and selected-file preview (`Foto`, `Kamera`, `File`, `Library` + `AttachmentPill` & `CameraCaptureModal`).
- [x] Make Skills searchable, inspectable and selectable (including **Nawak Clone** 11-stage suite & 25 MCP tools).
- [x] Make Settings controls stateful and persist appearance/language preferences (14 Material You seeds + 10 languages).
- [x] Add Voice interaction states with explicit permission gates, streaming TTS, Web VAD barge-in, 3 personas & Android 17 native controls.

### P1.2 — Brand and visual QA
- [x] Inventory original ZIP contents and preserve approved brand assets.
- [x] Integrate verified launcher/adaptive/monochrome resources & horizontal icon picker.
- [x] Use the mascot across app icon, About screen, and 8 vector expressions in `VoiceOrb`.
- [x] Validate dark, light, night-voice, and system themes; edge-to-edge and 120Hz GPU animations.
- [x] Capture preview/device checks and enforce Web/Preview/APK Parity Lock.

### P1 exit criteria
- [x] All visible primary controls have real actions.
- [x] Chat layout follows approved direction: user bubbles, free-flowing assistant content, and unified floating pill composer.
- [x] Ngobrol, Studio and Voice remain connected through shared conversation/handoff context.
- [x] Android CI builds debug & release APKs with passing lint/type-check.

## Separated Next-Focus Items (Pending)
Lihat daftar terpisah untuk pekerjaan backend produksi, *remote build worker*, dan pengujian perangkat fisik di [`docs/roadmap/NEXT-FOCUS-BACKLOG.md`](NEXT-FOCUS-BACKLOG.md).
