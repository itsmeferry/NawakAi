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
- **8 varian `activity-alias`** (default `LauncherAliasBurgundy` aktif, 7 lain non-aktif):
  1. `burgundy` (default, gradien `#2B060E → #6E0F22 → #9E1B32`)
  2. `sky_cyan`
  3. `periwinkle_indigo`
  4. `aqua_turquoise`
  5. `vibrant_azure`
  6. `mint_seafoam`
  7. `warm_butter`
  8. `coral_salmon`
- Tema tambahan (`sky`, `slate`, `twilight`, `elan`, `fae_opal`, `material_you`) dipetakan ke alias terdekat di `NawakSystemPlugin.setLauncherIconTheme()` agar jumlah alias tetap rapi (8) dan tepat satu ikon launcher aktif.
- Logo header di dalam aplikasi (`MascotAvatar.tsx` / `NawakAppIcon`) menggunakan komposit CSS (`--md-launcher-bg` + `web/public/assets/nawakai/mascot-peeking-fg.png` skala `1.5×`) sehingga warna latar berubah seketika mengikuti tema aktif tanpa reload.
- Catatan Android: pergantian ikon launcher di homescreen dapat memerlukan beberapa detik atau refresh launcher — perilaku normal platform Android.
