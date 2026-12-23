# Mode Eksekusi NawakAi

Dokumen ini menjelaskan kapan NawakAi memilih Mode Cepat, Mode Berpikir,
atau Mode Agentik. Istilah yang dipakai adalah istilah NawakAi sendiri,
selaras dengan kode di klien dan server.

## Tiga mode

| Mode | Nilai di kode | Kapan dipilih | Anggaran loop |
| --- | --- | --- | --- |
| Mode Cepat | `fast_agent` | Sapaan, tanya jawab ringan, penulisan dan ringkasan satu langkah, tugas alat tunggal seperti gambar/video/ekspor | 1 |
| Mode Berpikir | `thinking_agent` | Perbandingan, keputusan, hitungan, analisis risiko/manfaat, dan permintaan eksplisit `@Berpikir` atau `@thinking` | 3 |
| Mode Agentik | `agentic_full` | Riset web mendalam, pembangunan atau perbaikan project NawakStudio, lampiran kode, dan aksi berdampak tinggi yang butuh persetujuan | 5 |

Pipeline Nawak Clone tetap memakai mode khusus
`nawak_clone_11_stage` di NawakStudio.

## Urutan pemilihan

Router klien (`prototype/phase-1-web/src/services/intentRouter.ts`) dan
deteksi lokal server (`server/orchestrator.ts`) memakai urutan yang sama:

1. Riset mendalam, tugas NawakStudio, lampiran kode, dan aksi berdampak
   tinggi selalu Mode Agentik, walau kalimatnya juga mengandung kata
   perbandingan.
2. Di NawakNgobrol, isyarat berpikir — misalnya "bandingkan",
   "kelebihan dan kekurangan", "mana yang lebih baik", "hitung",
   "pertimbangkan dengan matang", atau mention `@Berpikir` — memilih
   Mode Berpikir.
3. Selain itu, Mode Cepat.

Daftar isyarat berpikir ada di `THINKING_CUE_PATTERNS` pada kedua file
di atas dan harus diubah bersamaan agar klien dan server tidak berbeda
keputusan.

## Cara Mode Berpikir berjalan

Mode Berpikir memakai jalur orkestrator yang sama dengan Mode Agentik —
Planner menyusun kerangka analisis, Ngobrol Specialist menyusun jawaban,
QA Reviewer memeriksa hasilnya — dengan dua batas:

- maksimal 3 loop, dan
- tidak menjalankan riset web atau eksekusi tool panjang. Bila tugas
  ternyata butuh data live atau pembangunan project, mode naik ke
  Mode Agentik.

Hasil orkestrator melaporkan `executionMode: "thinking_agent"` apa
adanya, dan BFF (`server/bffRouter.ts`) menerima nilai itu pada
`/orchestrator/run` maupun `/orchestrator/stream`.

## Hubungan dengan skill registry

`thinking_agent` adalah nilai sah pada `SkillExecutionMode` di
`prototype/phase-1-web/src/data/skillRegistry.ts`, sehingga metadata
skill dapat memakainya. Saat ini belum ada skill bawaan yang menjadikannya
mode bawaan; pemilihan Mode Berpikir dilakukan router berdasarkan
isi permintaan, bukan berdasarkan skill yang aktif.

Pemeriksaan QA Reviewer dan cakupan eval luring dijelaskan di
[verifier-eval.md](verifier-eval.md).
