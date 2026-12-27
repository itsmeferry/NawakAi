# Aturan Versioning NawakAi — RC ke Rilis v1.0.0

Status: DI-ACC Ferry 27 Des 2026, termasuk urutan rilis. Aturan ini menggantikan standar versioning lama di file ini.
Basis saat aturan ditetapkan: v0.11.99-beta / Build 132 (27 Des 2026). Bump APK berikutnya memakai aturan ini: **v0.12.0-rc / Build 133**.

## Penulisan versi

Format RC tanpa nomor rc: `vMAJOR.MINOR.PATCH-rc`
Contoh gaya penulisan: `v0.1.0-rc`. Untuk NawakAi sekarang lanjutannya `v0.12.0-rc` (tidak bisa mundur ke 0.1 karena versi sekarang sudah 0.11.99; Android/update checker akan menganggapnya lebih lama).

Selama RC, yang naik adalah PATCH: v0.12.0-rc → v0.12.1-rc → v0.12.2-rc.
Rilis stable memakai suffix `-stable` pada versi internal, tag, dan nama APK: v0.12.4-rc lolos → v0.12.0-stable. Aturan suffix ini berlaku mulai bump stable/hotfix berikutnya sesudah v0.12.1 (rilis lama v0.12.0/v0.12.1 tanpa suffix tidak di-rename; comparator updater memperlakukan tanpa suffix dan `-stable` sama-sama tahap stable).
Build/versionCode selalu +1 setiap bump (133, 134, 135, ...), tidak reset.

## Tahapan RC → Rilis, dan berapa kali naik versi

Satu siklus minor (mis. 0.12) aturannya:

| Tahap | Versi | Berapa kali bump | Syarat naik tahap |
|---|---|---:|---|
| RC awal | v0.12.0-rc | 1× | Fitur siklus ini beku, hanya bugfix |
| RC perbaikan | v0.12.1-rc s.d. v0.12.4-rc | maks 4× | Bug dari tes HP/backtest diperbaiki |
| Rilis stable | v0.12.0-stable | 1× | RC terakhir lolos checklist, tanpa blocker |
| Hotfix stable | v0.12.1-stable s.d. v0.12.2-stable | maks 2× | Bug penting setelah rilis |
| Siklus berikut | v0.13.0-rc | 1× | Fitur baru berikutnya mulai |

Aturan jumlahnya:
- RC per siklus: **minimal 1×, maksimal 5× bump** (0.12.0-rc sampai 0.12.4-rc).
- Kalau RC ke-5 masih belum lolos: siklus dinyatakan belum siap, kembali beta di minor berikutnya (mis. v0.13.0-beta), bukan RC tanpa batas.
- Stable per siklus: **1× rilis + maks 2× hotfix**.
- Total per siklus minor: **minimal 2× bump** (1 RC + 1 stable), **maksimal 8× bump** (5 RC + 1 stable + 2 hotfix).
- Patch tidak pernah sampai 10: lewat batas siklus, naik MINOR.

## Jalan menuju v1.0.0 (maksimal)

| Siklus | Tahap | Bump minimal | Bump maksimal |
|---|---|---:|---:|
| v0.12 | rc → stable | 2 | 8 |
| v0.13 | rc → stable | 2 | 8 |
| v0.14 | rc → stable | 2 | 8 |
| v0.15 | rc → stable | 2 | 8 |
| v0.16 | rc → stable | 2 | 8 |
| v0.17 | rc → stable | 2 | 8 |
| v0.18 | rc → stable | 2 | 8 |
| v0.19 | rc → stable | 2 | 8 |
| v1.0.0 | rc → rilis resmi | 2 | 6 |
| **Total dari sekarang** | **v0.11.99-beta → v1.0.0** | **18× bump** | **70× bump** |

v1.0.0 adalah batas maksimal tahap ini: setelah v0.19 stable, siklus berikutnya langsung v1.0.0-rc (bukan v0.20). Syarat v1.0.0: RC lolos checklist penuh + Play Store signing siap + tidak ada blocker.

Catatan: siklus minor boleh dilewati bila fitur sudah matang lebih cepat (mis. dari v0.14 stable langsung v1.0.0-rc). Angka 18–70 adalah rentang bila semua siklus 0.12–0.19 dipakai.

## Contoh urutan nyata berikutnya

v0.11.99-beta (Build 132)
→ v0.12.0-rc (133)
→ v0.12.1-rc (134, bila ada bug)
→ v0.12.0-stable (135, stable)
→ v0.12.1-stable (136, hotfix bila perlu)
→ v0.13.0-rc (137)
→ ... → v0.19.0-stable → v1.0.0-rc → v1.0.0-stable

## Aturan lain

- Fitur baru hanya masuk di awal siklus minor baru, tidak di tengah RC.
- Server/docs/workflow saja: tidak bump.
- Setiap bump: 8 file versi sinkron + CHANGELOG + Build +1.

## Urutan rilis detail (isi tiap siklus)

Setiap siklus polanya sama: `v0.XX.0-rc` → (perbaikan maks v0.XX.4-rc) → `v0.XX.0-stable` → (hotfix maks v0.XX.2-stable) → siklus berikut. Yang membedakan tiap siklus adalah fokusnya:

| Urutan | Siklus | Fokus | Gerbang lolos ke stable |
|---:|---|---|---|
| 1 | v0.12.0-rc → v0.12.0-stable | Stabilisasi inti: hasil tes HP v0.11.99 (@BuatPrompt, interview voice), drawer/popup, login Google/email | Tes HP Ferry lolos, backtest hijau, tidak ada blocker |
| 2 | v0.13.0-rc → v0.13.0-stable | NawakVoice: realtime, STT/TTS, suara konsisten, tugas suara | Tes suara di HP: cepat, tidak kaku, subtitle sinkron |
| 3 | v0.14.0-rc → v0.14.0-stable | Memory & kepintaran: opt-in memory, konsolidasi, koreksi 👎, kandidat mingguan | Memory terbukti dipakai balik, backtest per-skill stabil |
| 4 | v0.15.0-rc → v0.15.0-stable | Skill & menu: 16 skill + @skill, template, verifier faktual | Semua skill lolos backtest, tidak ada menu label-saja |
| 5 | v0.16.0-rc → v0.16.0-stable | Media: gambar, dokumen/PDF, video (render bila provider/dana siap, kalau belum blueprint jujur) | Hasil media terverifikasi, kuota/error ditangani rapi |
| 6 | v0.17.0-rc → v0.17.0-stable | Akun & keamanan: multi-account, AppLock PIN/biometrik, firestore.rules deploy, privasi | Login/logout/add-account lolos, rules terdeploy |
| 7 | v0.18.0-rc → v0.18.0-stable | Polish & aksesibilitas: UI final, performa, TalkBack, font besar, safe-area | Audit aksesibilitas + tes HP layar penuh lolos |
| 8 | v0.19.0-rc → v0.19.0-stable | Siap publik: Play Store signing, listing, kebijakan privasi, crash/ANR bersih | Paket Play siap unggah, checklist publik lolos |
| 9 | v1.0.0-rc → v1.0.0-stable | Rilis resmi pertama | RC lolos checklist penuh, Ferry ACC rilis |

Aturan urutannya:
- Siklus dikerjakan berurutan 0.12 → 0.19 → 1.0.0; fokus boleh ditukar urutannya dengan ACC Ferry, tapi satu siklus satu fokus.
- Siklus boleh dilewati/digabung bila fokusnya sudah terbukti lolos lebih cepat (mis. media belum ada dana: v0.16 tetap jalan dengan blueprint jujur, tidak menahan siklus lain).
- Fitur baru di luar fokus siklus menunggu siklus berikutnya, tidak menyusup ke RC berjalan.
- Setiap stable dicatat di CHANGELOG sebagai tonggak siklus; RC tidak diumumkan sebagai rilis resmi.

## Konvensi tag, changelog, dan file versi

- Tag Git memakai prefix `v`, sama persis dengan versi internal: `v0.12.0-rc`, `v0.12.0-stable`, `v1.0.0-stable`. Comparator updater: tahap stable (`-stable` atau tanpa suffix pada rilis lama) selalu lebih baru dari `-rc`/`-beta` siklus yang sama berapa pun patch RC-nya; antar-stable patch menentukan urutan hotfix.
- Setiap bump dicatat di `CHANGELOG.md` sebelum tag dibuat.
- Setiap bump menyinkronkan seluruh file versi (package.json, package-lock.json, `app/build.gradle.kts`, konstanta versi klien, README, dan metadata test) dalam satu PR rilis.
- `versionCode`/Build wajib naik +1 pada setiap APK baru dan tidak boleh mundur atau sama, karena Android menolak update dengan versionCode yang tidak lebih besar.
