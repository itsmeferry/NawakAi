# Cleanup tahap 6 — asset & fitur tak terpakai

Basis: main setelah PR #169 (v0.12.0-rc/Build 133). Tanpa bump;
efek client terasa di APK berikutnya.

## Dihapus (terverifikasi nol pemakai produksi)

- `web/public/pwa-{192x192,512x512,maskable-512x512}.png` — manifest
  PWA aktif memakai `icon-192.png`/`icon-512.png` (purpose any +
  maskable), jadi trio lama yatim. Logo README dialihkan ke
  `icon-512.png`.
- `web/public/nawakvoice-orb.png` + entri `includeAssets` — hanya
  precache, nol UI.
- 36 drawable v4 (`ic_nawak_*.webp`, `ic_nawak_launcher.png`,
  `nawakai_v4_mascot_monochrome.png`) — nol referensi;
  `nawakai_v4_mascot_tintable.png` dipertahankan (manifest +
  notifikasi).
- `PaletteSelectionCards.tsx` + `onboardingFlow.ts` (test-only;
  onboarding memakai PersonalizationView). Test regresi palet
  dipertahankan dengan turunan langsung dari token tema.
- `PWAInstallButton` (nol pemakai; `OfflineIndicator` tetap),
  `getAdaptiveZigZagRecommendations` + pool rekomendasi (habit
  profile tetap dipakai AppContext).
- Tabel voice v14 tak terpakai: `VOICE_PALETTE_META`,
  `VOICE_THINKING_MS`, `VOICE_IDLE_LEVEL_SQUINT`,
  `GAYA_BASE_SHAPES`, `VOICE_LISTENING_BY_LEVEL`, `VOICE_EXPR_DEFS`,
  `EyeShapeSpec`.
- Wrapper native tak terpasang: `enterInteractiveVoicePip`,
  `handoffSessionToDevice`, `registerNativeBackButton`
  (bubble/live-update/back hierarkis produksi tidak disentuh).
- Rantai auth Supabase client (`startEntryAuthCheck`,
  `createSupabaseAuthClient`, config/tipe terkait) +
  `@supabase/supabase-js` + `VITE_SUPABASE_*` contoh env. Login
  produksi Firebase; Supabase server untuk memory/artifacts
  TIDAK disentuh. Test auth ditulis ulang untuk jalur Firebase.

## Dipertahankan dengan sengaja

- PNG eyes pack tetap di lokasi resmi
  `web/public/assets/nawakai/eyes/` (111 file); hanya dikeluarkan
  dari precache Workbox (`globIgnores`) karena runtime memakai
  WebP. `preview_sheet.png` juga keluar precache.
- `esbuild` direct dipertahankan sebagai pin peer vite/tsx.
- Draft PR #13 tidak ditutup pada tahap ini; keputusan terpisah.
