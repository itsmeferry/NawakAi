# Standar Aturan Versi APK

Panduan penomoran versi global untuk seluruh proyek aplikasi Android (`versionName` dan `versionCode`) dengan alur rilis terstruktur dari tahap pengembangan awal hingga rilis publik.

## 1. Alur Tahapan Rilis

Setiap rilis mayor mengikuti empat fase berurutan:

**`alpha` → `beta` → `rc` → `stable`**

| Fase | Rentang `versionName` | Kenaikan | Batas Maksimal | Tujuan & Kriteria |
| :--- | :--- | :--- | :--- | :--- |
| **Alpha** | `0.0.1-alpha` – `0.0.9-alpha` | `+0.0.1` | 9–10x build | Uji internal developer, fitur belum lengkap, UI masih bisa berubah drastis. |
| **Beta** | `0.1.0-beta` – `0.9.0-beta` | `+0.1.0` | 9–10x gelombang | Fitur utama sudah lengkap (*feature complete*), siap uji terbatas/publik. |
| **RC** | `1.0.1-rc` – `1.0.9-rc` | `+0.0.1` | 9x build | *Release Candidate*: fitur dikunci, hanya perbaikan bug kritis sebelum rilis. |
| **Stable** | `1.1.0` | — | Rilis resmi | Lolos uji RC tanpa bug kritis, siap distribusi produksi. |

> **Catatan fleksibilitas di fase Beta:** Jika ditemukan bug di tengah gelombang beta (misalnya pada `0.2.0-beta`) yang harus cepat ditambal tanpa menghitungnya sebagai gelombang fitur baru, naikkan digit paling belakang (`0.2.1-beta`, `0.2.2-beta`).

## 2. Aturan Wajib `versionCode` (Android)

Berbeda dengan `versionName` yang dibaca manusia, `versionCode` adalah bilangan bulat yang dibaca sistem Android dan Play Store:

1. **Mulai dari `1`** pada build `0.0.1-alpha`.
2. **Wajib naik `+1`** pada setiap build APK baru yang dihasilkan (termasuk hotfix, beta, RC, dan stable).
3. **Tidak boleh mundur atau sama** dengan versi sebelumnya, karena Android menolak pemasangan update APK jika `versionCode` tidak lebih besar dari yang sudah terpasang.
4. Tidak harus menunggu kuota maksimal fase habis untuk naik tahap. Jika di `0.0.5-alpha` (`versionCode = 5`) aplikasi sudah siap masuk Beta, build berikutnya langsung menjadi `0.1.0-beta` (`versionCode = 6`).

## 3. Aturan Pasca-Rilis (`1.1.0` ke atas)

Setelah aplikasi mencapai rilis stabil **`1.1.0`**, gunakan pola kenaikan berikut:

- **Perbaikan Bug / Hotfix (`+0.0.1`):** `1.1.1`, `1.1.2`, `1.1.3`, dst.
- **Penambahan Fitur Baru (`+0.1.0`):** `1.2.0`, `1.3.0`, `1.4.0`, dst.
  - Jika fitur baru butuh pengujian terlebih dahulu, gunakan suffix: `1.2.0-beta` → `1.2.0-rc` → `1.2.0`.
- **Rombak Besar / Generasi v2:** Mengulang siklus RC di blok angka baru (`2.0.1-rc` – `2.0.9-rc`) lalu rilis stabil di **`2.1.0`**.

## 4. Contoh Penerapan di `app/build.gradle.kts`

```kotlin
android {
    defaultConfig {
        applicationId = "com.contoh.app"
        minSdk = 26
        targetSdk = 35

        // Naikkan +1 setiap build APK baru
        versionCode = 1

        // Ikuti pola: 0.0.1-alpha | 0.1.0-beta | 1.0.1-rc | 1.1.0
        versionName = "0.0.1-alpha"
    }
}
```

## 5. Konvensi Tag Git & Changelog

Gunakan prefix `v` pada Git tag agar konsisten di seluruh repositori dan alur rilis CI/CD:

- Alpha: `git tag v0.0.1-alpha`
- Beta: `git tag v0.1.0-beta`
- RC: `git tag v1.0.1-rc`
- Stable: `git tag v1.1.0`

Sebelum melakukan bump versi dan membuat tag baru, catat perubahan utama di `CHANGELOG.md` dengan format ringkas:

```markdown
## [0.1.0-beta] - YYYY-MM-DD
### Added
- Fitur utama selesai dan siap diuji terbatas.

### Fixed
- Perbaikan bug dari fase alpha.
```
