# Cleanup tahap 4 — legacy server

Basis: main setelah PR #167 (cleanup tahap 3), versi tetap v0.12.0-rc/Build 133.
Tanpa bump: perubahan script dev lokal + penghapusan legacy + guard script admin;
tidak mengubah entry produksi.

## Audit

- `web/server.ts` adalah fallback Gemini-only lama (model hardcoded, tanpa BFF
  router, memory, share, voice, dan routing multi-provider). Satu-satunya
  pemakai adalah script `dev`/`start` di `web/package.json`.
- `server.ts` di root repo adalah BFF kanonis produksi (Render): BFF router,
  suggestions, Gemini fallback/stream, share link, Vite middleware saat dev,
  static `web/dist` atau API-only saat production.
- `web/.env.example` hanya memuat contoh AI Studio lama (GEMINI_API_KEY,
  APP_URL, VITE_OMNIROUTE_URL). Contoh env kanonis adalah `.env.example` root
  (server + VITE_*); untuk build Vite lokal, nilai `VITE_*` ditaruh di
  `web/.env.local`.

## Perubahan

- Script `dev`/`start` web kini menjalankan `../server.ts` (root). Karena
  dependensi terpasang di `web/node_modules`, script membuat symlink
  `node_modules` di root bila belum ada — pola yang sama dengan layout
  produksi Render — dan mengabaikannya bila sudah ada (EEXIST).
- `web/server.ts` dan `web/.env.example` dihapus.
- `scripts/bootstrap-developer.mjs`: contoh project diperbaiki ke
  `nawakai-app`, dan guard keras menolak jalan bila `FIREBASE_PROJECT_ID`
  bukan persis `nawakai-app` atau service account berasal dari project lain
  (termasuk project Nashira). Guard berjalan sebelum `firebase-admin`
  diimpor. Contoh perintah di `docs/firebase-login.md` ikut diperbaiki;
  refresh docs basi menyeluruh adalah tahap 5.

## Risiko Render

- Entry produksi tidak berubah: root `server.ts` tidak disentuh, build tetap
  dari `web/`, dan symlink root `node_modules` yang sudah ada di Render
  membuat langkah link di script menjadi no-op (EEXIST diabaikan).
- Bila start command Render ternyata `npm start` dari `web/`, hasilnya kini
  BFF root yang benar (sebelumnya fallback Gemini-only) — itu perbaikan,
  bukan regresi, dan konsisten dengan BFF live saat ini.
- Yang perlu dicek setelah merge: health BFF produksi tetap OK pada deploy
  berikutnya. Tidak ada perubahan env, port (`APP_PORT`), atau path dist.
