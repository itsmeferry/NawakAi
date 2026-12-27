# Cleanup tahap 7 — Dependabot

Basis main `30facde` v0.12.0-rc/Build 133 (setelah PR #170 merged). Tanpa bump.

## Inventaris 13 PR Dependabot relevan

### GitHub Actions (batch pertama, via AI Studio — workflow tidak bisa diedit Muse app)
- PR #17 `actions/setup-node` v4 → v7 (ESM, security overrides)
- PR #16 `actions/cache` v4 → v6 (ESM, patch keamanan)
- PR #15 `gradle/actions` v4 → v6 (patch keamanan; catatan: v6 menerima Terms of Use komponen caching)

### Web (batch PR ini)
- PR #42 `@tanstack/react-virtual` 3.14.34 → 3.15.4 — diambil
- PR #45 `@types/react` 19.3.3 → 19.3.4 — diambil
- PR #46 `typescript` 7.0.2 → 7.1.2 — diambil
- PR #43 `@types/node` 22.20.8 → 26.6.12 — **tidak diambil apa adanya**: runtime CI Node 24, jadi dinaikkan ke `^24.19.5` agar tipe cocok runtime
- PR #44 `express` 4.22.3 → 5.3.0 + `@types/express` — **ditahan**: major breaking, `app.get('*')` di `server.ts` tidak valid di path-to-regexp v8 (harus `/*splat`); perlu PR migrasi tersendiri + uji route produksi. `npm audit` saat ini bersih.

### Gradle/Android (rencana batch berikutnya, belum dikerjakan)
- PR #149 `androidx.biometric` 1.1.0 → 1.4.0 (lompat besar, uji AppLock di HP)
- PR #148 `com.google.gms.google-services` 4.4.2 → 4.6.0
- PR #147 `kotlinx-coroutines-android` 1.10.2 → 1.11.0 (breaking hanya Wasm/JS)
- PR #20 `androidx.coordinatorlayout` 1.3.0 → 1.4.0
- PR #19 `androidx.core:core-ktx` 1.19.1 → 1.20.0
Rencana: satu PR batch Gradle dari main terbaru, CI assemble-android hijau, lalu uji HP AppLock/login sebelum merge; PR Dependabot lama ditutup superseded setelah PR batch siap.

## Verifikasi batch web
- tsc bersih, web test 217/217, server test 153/153, build sukses.
