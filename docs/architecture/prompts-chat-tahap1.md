# Tahap 1 prompts.chat — penguatan 14 template skill

Sumber inspirasi: [f/prompts.chat](https://github.com/f/prompts.chat)
(dataset prompt berlisensi CC0; kode situs MIT). Isi prompt **tidak
diimpor mentah** — yang diambil pola kerjanya saja:
input → langkah kerja → format output → batasan → verifikasi,
diadaptasi ringkas berbahasa Indonesia ke template yang sudah ada di
`server/promptEngine.ts` (`CURATED_SEED_TEMPLATES`).

## Yang diperkuat (14 skill katalog)

1. Nawak Clone — gerbang PRD ringkas sebelum 11 aspek + validasi bisnis.
2. Social & Brand Copywriter — platform/audiens/tujuan/nada, hook+CTA,
   larangan klaim palsu.
3. Bahasa Daerah & Walikan — mode terjemahkan/perbaiki/jelaskan nuansa,
   kata ambigu ditandai.
4. Structured Document Drafter — format per jenis dokumen, `[isi: ...]`,
   checklist kelengkapan.
5. PDF & File Summarizer — isi vs inferensi dipisah, rujukan halaman/bagian.
6. Topic & Market Explorer — klaim/bukti/sumber/bukti tandingan/keyakinan,
   anti sitasi karangan.
7. Poster & Visual Concept — 2–3 konsep, negative prompt, anti merek
   berhak cipta.
8. Daily Focus & Task Breakdown — ketergantungan, estimasi, energi,
   langkah pertama dua menit.
9. Android Compose Scaffolder — mode pemula, error jadi tindakan,
   versi tidak dikunci.
10. Responsive Web Workspace — state loading/kosong/error + aksesibilitas.
11. Multi-File Bug Investigator — format temuan terstruktur, bug terbukti
    vs dugaan.
12. Table & KPI Structurer — pertanyaan bisnis, definisi metrik,
    kualitas data, insight.
13. Voice-to-Workflow Router — balasan pendek, klarifikasi hanya bila
    ambigu/destruktif (engine suara NawakAi dipertahankan).
14. Accessible Audio Summary — jeda napas, angka/singkatan sebagaimana
    diucapkan, tempo.

## Saringan

Tidak diambil: jailbreak (keluarga DAN), manipulasi, simulasi terminal
imajiner, generator kata sandi via chat, karakter/merek berhak cipta,
diagnosis medis, saran saham/kasino, klaim akses alat yang tidak dimiliki
NawakAi, dan prompt "act as…" satu kalimat tanpa format/kriteria.

## Verifikasi

`server/__tests__/skillTemplateQuality.test.ts` menjaga penanda kualitas
tiap template, batas panjang 45–220 kata, dan ketiadaan pola jailbreak.
Golden backtest per skill (fase 4) tetap memverifikasi dispatch template.
