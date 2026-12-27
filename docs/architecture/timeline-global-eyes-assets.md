# Timeline Global + Asset Mata Terpusat

Basis: main `99e6a1d` v0.12.0-rc/Build 133.

## Asset mata — satu lokasi resmi

Lokasi tunggal: `web/public/assets/nawakai/eyes/{webp-white,webp-navy,png-white,png-navy}/`
plus `README.md`, `manifest.json`, `preview_sheet.png` (111 file dari NawakAi_Eyes_Pack_27).
Pemakai: NawakVoice (`voiceExpression.ts`), avatar Profil (`profileData.ts`),
`TimelineEyesLoader`. Dilarang membuat folder mata baru (mis. `eyes-thinking/`)
atau menyalin ulang file yang sama — ambil dari lokasi resmi ini.

Audit 27 Des 2026: repo lama punya `web/public/assets/nawak-eyes/` (27 WebP putih)
dan `nawakai/eyes/` (8 putih + 8 navy); 8 putih duplikat identik (hash sama).
Data URI WebP lain di repo bukan mata: adegan onboarding (2), frame morph splash (6)
— tetap di tempatnya karena bukan ekspresi mata dan splash butuh tekstur di bundle.
Export mati `MASCOT_SRC` (badan tanpa mata, tanpa pemakai) dihapus.

Catatan push: jalur push Muse hanya UTF-8, jadi file biner pack yang belum ada di
repo (19 WebP putih, 19 WebP navy, 54 PNG, preview_sheet.png) harus ditambahkan
ke branch ini lewat AI Studio sebelum merge, lalu folder lama
`web/public/assets/nawak-eyes/` dihapus. Prompt persisnya ada di PR ini.

## Timeline

Satu komponen `UnifiedThoughtTimeline` + `TimelineEyesLoader` untuk NawakNgobrol
(live dan tersimpan identik) dan NawakStudio. Tier 0 sapaan murni skip timeline;
node hanya muncul dari milestone nyata (request/stream/fase orchestrator SSE/
validasi/file diterapkan), tanpa timer palsu di klien maupun server. Studio
memvalidasi output per jenis project dan mencoba tepat 1x perbaikan otomatis
sebelum berkas diterapkan; gagal tetap jujur `Selesai dengan catatan`.
