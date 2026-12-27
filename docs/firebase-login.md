# Migrasi Login NawakAi ke Firebase

> Status (2026-12-27): **live** di project Firebase terpisah **`nawakai-app`** — Email/Password + verifikasi, profil Firestore realtime, `@itsmefsw` custom claim Developer, multi-akun, dan Google Sign-In native Android (rilis v0.11.67-beta, `app/google-services.json` terpasang untuk `com.nawakai.fsw`). Sisa manual owner: deploy `firestore.rules` terbaru untuk sinkron cloud `avatarPreset` + `phoneNumber`. Bagian audit di bawah adalah catatan historis bertanggal, bukan instruksi aktif.

## 1. Project Firebase
- **Project aktif:** `nawakai-app` (project number `812031033882`), khusus NawakAi `com.nawakai.fsw`.
- **Firestore Database ID (named database):** `ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c`
- **Region Firestore yang diminta saat provisi:** `asia-southeast2` (Jakarta) — silakan verifikasi region final di Firebase Console.

> ⚠️ **Historis — jangan dipakai:** project `prismatic-quarter-h4cnq` yang dulu diprovisikan AI Studio ternyata project produksi **Nashira Tahlil** (`com.nashira.fsw`). Jangan pernah mendaftarkan NawakAi, mengganti nama, atau mengunduh konfigurasi dari project itu; pool Auth kedua aplikasi tidak boleh tercampur. Penyebutan project tersebut di bagian audit historis dokumen ini hanya catatan kejadian, bukan instruksi.

## 2. Registrasi App Web & Android (`com.nawakai.fsw`)
1. Package Android terverifikasi dari `app/build.gradle.kts`: **`com.nawakai.fsw`**.
2. Di Firebase Console → Project Settings → Add app → **Android**:
   - Package name: `com.nawakai.fsw`
   - Tambahkan **SHA-1 & SHA-256** debug keystore **dan** release keystore (yang dipakai CI / rilis APK).
   - Unduh `google-services.json` lalu letakkan di **`app/google-services.json`** (root repo memakai struktur `app/`, bukan `android/app/`).
3. Tambahkan plugin Google Services di Gradle hanya setelah `app/google-services.json` tersedia agar CI tidak gagal saat file belum ada.
4. Web App terdaftar di project `nawakai-app`; 7/7 GitHub Actions Variables `VITE_FIREBASE_*` aktif di CI.

## 3. Provider Authentication
Di Firebase Console → Authentication → Sign-in method:
- **Google Sign-In:** aktif di `nawakai-app`, termasuk native Android via Credential Manager (SHA fingerprint terdaftar, `app/google-services.json` di repo).
- **Email/Password:** aktif, termasuk verifikasi email dan reset kata sandi.
- **Email Enumeration Protection:** Aktifkan di Authentication → Settings bila tersedia.
- **Phone Auth (OTP):** Opsional. Bila ingin verifikasi nomor telepon di menu Profil berjalan, aktifkan Phone Auth + reCAPTCHA/App Check di Console. Saat belum aktif, menu Profil jujur menampilkan status bahwa OTP memerlukan aktivasi Console dan tidak menandai nomor sebagai terverifikasi.
- **Firebase Storage:** Aktifkan di Console dan deploy `storage.rules` agar unggah foto avatar bekerja.

## 4. Environment Variable Client (`.env.example`)
Isi di environment lokal/build (bukan di repo):
```env
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_FIRESTORE_DATABASE_ID=""
```
- `VITE_FIREBASE_FIRESTORE_DATABASE_ID` **wajib diisi** bila memakai database Firestore Enterprise bernama (selain `(default)`).
- **Supabase BFF server tetap aktif**: `server/config.ts`, `server/memoryStore.ts`, `server/promptEngine.ts`, dan `server/bffRouter.ts` tetap menggunakan `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` untuk memori pengguna dan template prompt.
- Migrasi SQL `server/db/migrations/006_user_profiles_onboarding.sql` dan `007_profiles_username.sql` berstatus **legacy** untuk jalur login baru.
- Key penyimpanan lokal lama `nawakai_vnext_phase1_v5` **tidak diubah/dihapus**.
- Tanpa env `VITE_FIREBASE_*`, aplikasi tetap berjalan di mode interim lokal agar pengguna lama tidak terkunci.

## 5. Model Data Firestore
- `users/{uid}`: profil privat pengguna (`uid`, `email`, `emailVerified`, `displayName`, `username`, `usernameLower`, `photoURL`, `phoneNumber`, `phoneVerified`, `ageGroup`, `subscriptionPlan`, `subscriptionSource`, `providerIds`, `role`, `onboardingCompleted`, `onboardingCompletedAt`, `language`, `colorTheme`, `createdAt`, `updatedAt`, `lastLoginAt`).
- `usernames/{usernameLower}`: indeks keunikan tanpa PII (`uid`, `username`, `createdAt`).
- Referensi schema: `firebase-blueprint.json`.
- Username `itsmefsw` dikunci khusus untuk `fsurya1992@gmail.com` dengan `email_verified == true`.

## 6. Deploy Security Rules
- `firestore.rules` telah lolos `@firebase/eslint-plugin-security-rules` (**0 error, 0 warning**) dan **telah dideploy** ke database `ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c`.
- Untuk deploy ulang manual:
  ```bash
  firebase deploy --only firestore:rules,storage
  ```
- Catatan: `firestore.rules` memakai `existsAfter`/`getAfter` sehingga reservasi username dan pembuatan/klaim profil wajib dijalankan dalam satu transaksi atomik.

## 7. Bootstrap Role Developer (`fsurya1992@gmail.com` / `@itsmefsw`)
1. Ferry login/daftar menggunakan **Google `fsurya1992@gmail.com`** (atau email/password lalu selesaikan verifikasi email).
2. Jalankan script lokal **di luar bundle client**:
   ```bash
   npm --prefix /tmp/admin-tools install firebase-admin
   GOOGLE_APPLICATION_CREDENTIALS=/path/di-luar-repo/service-account.json \
   FIREBASE_PROJECT_ID=nawakai-app \
   FIREBASE_DATABASE_ID=ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c \
   node scripts/bootstrap-developer.mjs
   ```
3. Di menu Profil → ketuk **Email** → **Segarkan status verifikasi & role** (memanggil `getIdTokenResult(true)`) atau logout-login ulang.
4. Otorisasi Developer selalu diperiksa dari custom claim Firebase Auth (`request.auth.token.role == 'developer' && email_verified == true`), bukan dari field Firestore.

## 8. Menjalankan Test Rules di Emulator
Memerlukan **JDK (Java)** dan Firebase CLI:
```bash
npm --prefix /tmp/rules-test install @firebase/rules-unit-testing firebase tsx
firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
```
*(Catatan: container AI Studio tidak memiliki runtime Java sehingga eksekusi emulator harus dijalankan di mesin lokal atau CI ber-JDK.)*

## 9. Checklist Tes HP (Samsung Galaxy S21 Ultra)
1. Fresh install → Splash fullscreen → Login (tanpa kedipan).
2. Daftar email baru → username `@...` tersedia → Onboarding bahasa + warna → Beranda.
3. Tutup-buka app → langsung Beranda.
4. Logout → login akun lama → langsung Beranda (onboarding tidak diulang).
5. Continue with Google (setelah native plugin + SHA + `google-services.json` terpasang).
6. Coba username yang sudah dipakai → ditolak jelas.
7. Coba `@itsmefsw` dengan akun lain → ditolak.
8. Login `fsurya1992@gmail.com` + bootstrap → `@itsmefsw` & badge **Developer** muncul.
9. Lupa kata sandi → email reset terkirim.
10. Offline dengan sesi lama → Beranda tetap terbuka dari cache; online lagi → tersinkron.
11. Back Android: Beranda minimize; Onboarding tidak balik ke Login; replay kembali ke Settings.
12. Menu Profil: edit nama/foto/usia tersimpan & sinkron setelah tutup-buka app.
13. **Tambahkan akun** (tanpa badge `Segera hadir`): tambah akun kedua → beralih A→B→A tanpa password selama sesi valid, data/cache per UID tidak tercampur.
14. **Keluar** dari akun aktif → berpindah ke akun lain atau Login; listener lama berhenti.

## 10. Peringatan Keamanan
- **Jangan pernah** commit, menempel di chat, atau memasukkan ke env `VITE_*`: service account JSON, private key, password, atau refresh token mentah.
- Selalu tinjau dan perketat `firestore.rules` dan `storage.rules` sebelum distribusi luas.

---

## 11. Audit Akhir — HISTORIS (Basis `a586f86` — `v0.11.63-beta` / Build `96`, `2026-12-25`)

> Tabel dan pilihan project di bagian ini adalah potret keadaan 2026-12-25 sebelum aktivasi `nawakai-app`. Status aktif ada di kepala dokumen; jangan menjalankan opsi project lama di bawah.

| Area | Status | Bukti & Catatan |
|---|---|---|
| Email/Password + Google web + reset + verifikasi | ✅ Kode / ⚠️ Console | `firebaseAuth.ts`, `LoginView.tsx`. Provider Email/Password & Android native Google (SHA + `google-services.json`) masih menunggu Console Ferry. |
| Username unik atomik `usernames/{usernameLower}` | ✅ | `runTransaction` di `userProfile.ts` + `existsAfter`/`getAfter` di `firestore.rules`. `@itsmefsw` khusus `fsurya1992@gmail.com` terverifikasi. |
| Sinkron Profil (`onSnapshot`, avatar, `@username`, badge Dev, usia, langganan) | ✅ (diperbaiki) | Audit menemukan `refreshActiveClaims` belum menyinkronkan `emailVerified` terbaru ke Firestore — **diperbaiki** di branch `fix/firebase-audit-ci`. |
| Multi-akun A→B→A & isolasi cache | ✅ (diperbaiki) | Audit menemukan `switchAccount`/`completeAddAccount`/`logoutLocalSession`/`removeAccountFromDevice` belum mereset `isDeveloperClaim=false` & `onboardingCompleted` per UID secara sinkron — **diperbaiki** dengan `readTransitionStateForUid()` + unit test. |
| Keluar / logout nyata | ✅ | `signOutFirebase` + stop listener `onSnapshot` + switch akun tersisa / Login replace. |
| `onboardingCompleted` per akun + cache per UID | ✅ | `onboardingSync.ts` + `AppContext.tsx` + `readTransitionStateForUid`. |
| Rules Firestore + Storage + Emulator CI | ⚠️ Sedang dibuktikan CI | `firestore.rules` lolos ESLint (`0` error) dan terdeploy di `prismatic-quarter-h4cnq`; job `firestore-rules-emulator` ditambahkan ke `.github/workflows/android-ci.yml` (JDK 25 — lulus 7/7 test emulator di CI Run #362). `storage.rules` menunggu aktivasi Storage di Console. |
| Env build CI (`VITE_FIREBASE_*`) & `app/google-services.json` | ❌ Blocker Rilis | GitHub Secrets saat ini hanya berisi keystore & Telegram; **belum ada `VITE_FIREBASE_*`** dan **`app/google-services.json` belum ada**. APK `v0.11.63-beta` masih berjalan di mode interim lokal. |
| Role Developer (`fsurya1992@gmail.com` / `@itsmefsw`) | ❌ Manual Ferry | Menunggu login + verifikasi email + eksekusi lokal `scripts/bootstrap-developer.mjs`. |
| UI ACC, BFF Supabase, `nawakai_vnext_phase1_v5` | ✅ | Tidak di-redesign, BFF Supabase memori/prompt tetap utuh, key storage lama tidak disentuh. |

### Pilihan Project Firebase — HISTORIS, sudah diputuskan (project terpisah `nawakai-app`, bukan opsi (a))
- **Opsi (a) — Pakai project hasil provisi AI Studio:** Project ID `prismatic-quarter-h4cnq` (Database ID `ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c`, rules sudah terdeploy). Ferry cukup meminta/memastikan akses Owner di Firebase Console, rename Display Name ke `NawakAi`, lalu aktifkan Email/Password + Storage + daftarkan Android `com.nawakai.fsw` (SHA debug & release) + taruh `app/google-services.json` + isi GitHub Variables/Secrets `VITE_FIREBASE_*`.
- **Opsi (b) — Buat project baru milik penuh Ferry bernama `NawakAi`:** Buat project baru di akun Google Ferry (region `asia-southeast2` Jakarta), aktifkan Email/Password + Google + Storage, daftarkan Web & Android `com.nawakai.fsw` (SHA debug & release), deploy `firestore.rules` & `storage.rules`, letakkan `app/google-services.json`, lalu isi GitHub Variables/Secrets `VITE_FIREBASE_*` (termasuk `VITE_FIREBASE_FIRESTORE_DATABASE_ID` bila memakai named database).

### Status Aktivasi Live (`v0.11.64-beta` / Build `97`, `2026-12-25`)
- Project Firebase aktif: **`nawakai-app`** (Project number `812031033882`, database `ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c`).
- Terverifikasi live: `firestore.rules` aktif (`users` GET 403, `usernames/{valid}` GET 404, `usernames` LIST 403), provider Email/Password aktif, `localhost` ada di Authorized domains, dan 7/7 GitHub Actions Variables `VITE_FIREBASE_*` terisi.
- Lanjutan yang sudah terjadi sesudah catatan ini: `app/google-services.json` terintegrasi + Google native rilis v0.11.67-beta, role Developer `@itsmefsw` live. Sisa: deploy `firestore.rules` terbaru (avatarPreset/phoneNumber) dan aktivasi Storage bila unggah avatar cloud diinginkan.
