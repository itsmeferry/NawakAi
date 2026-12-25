# Launcher Icon — Burgundy Mengintip (Opsi A)
ACC Ferry 2026-12-24. Background gradien burgundy #2B060E -> #6E0F22 -> #9E1B32,
foreground maskot resmi mengintip sudut: rotasi 12 derajat, skala 120% area terlihat,
pusat (37%,62%), crop kiri & bawah, kedua mata utuh. Monochrome/themed mengikuti wallpaper.
Master HD 3600x3600 @600 DPI (sumber maskot 1266px @600dpi, upscale Lanczos).
Binary PNG (mipmap mdpi-xxxhdpi foreground/background/monochrome/legacy/round,
Play Store 512, web icons) dibungkus di pack zip dan dipasang via Termux
karena jalur push Muse hanya UTF-8. Lihat README di dalam zip.

## Pemasangan Aset & Varian Tema (`activity-alias`)

- Seluruh mipmap `mdpi`–`xxxhdpi` (5 file per density), ikon web (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.ico`), serta master HD (`docs/branding/launcher/master/` 3600×3600 @600 DPI + `1024px` + `playstore/ic_launcher_playstore_512.png`) dipasang langsung tanpa kompresi ulang dari `nawakai-launcher-pack-burgundy.zip`.
- **16 varian `activity-alias`** = 16 palet global, tepat satu aktif (default manifest `LauncherAliasBurgundy` aktif untuk instalasi lama, 15 lain non-aktif sampai tema dipilih):
  1. `burgundy_klasik` — **Official NawakAi** (gradien `#2B060E → #6E0F22 → #9E1B32`)
  2. `burgundy_emas` — **Official NawakAi** (gradien `#20060D → #4A0E1C → #8C2438`)
  3. `sky`, 4. `slate`, 5. `twilight`, 6. `elan`, 7. `fae_opal`, 8. `material_you`
  9. `sky_cyan`, 10. `periwinkle_indigo`, 11. `aqua_turquoise`, 12. `vibrant_azure`
  13. `mint_seafoam`, 14. `warm_butter`, 15. `coral_salmon`, 16. `burgundy` (Burgundi biasa, gradien `#4A0E23 → #7B1E3A → #B23A5A`)
- Mapping `NawakSystemPlugin.setLauncherIconTheme()`: tiap id palet (termasuk strip lama `burgundy-klasik`) ke aliasnya sendiri; id tak dikenal jatuh ke Official Burgundy Klasik. Tidak ada lagi pemetaan ke alias terdekat.
- Tiap alias adaptive-icon XML (`mipmap-anydpi-v26`, minSdk 26): background gradien vektor per palet + foreground maskot mengintip + monochrome yang sama dari pack, jadi tidak perlu binary PNG baru. `material_you` background statis seed biru-ungu (adaptive icon tidak bisa mengikuti wallpaper secara realtime); ikon themed/monochrome tetap mengikuti wallpaper bila diaktifkan launcher.
- Logo header di dalam aplikasi (`MascotAvatar.tsx` / `NawakAppIcon`) menggunakan komposit CSS (`--md-launcher-bg` + `web/public/assets/nawakai/mascot-peeking-fg.png` skala `1.5×`) sehingga warna latar berubah seketika mengikuti tema aktif tanpa reload.
- Catatan Android: pergantian ikon launcher di homescreen dapat memerlukan beberapa detik atau refresh launcher — perilaku normal platform Android.
