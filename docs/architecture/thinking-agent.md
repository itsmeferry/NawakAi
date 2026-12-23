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

## Urutan pemilihan dan penjaga salah-picu

Router klien (`web/src/services/intentRouter.ts`) dan
deteksi lokal server (`server/orchestrator.ts`) memakai urutan dan
logika isyarat yang sama (`hasThinkingCues` di kedua file, harus diubah
bersamaan):

1. Riset mendalam, tugas NawakStudio, lampiran kode, dan aksi berdampak
   tinggi selalu Mode Agentik, walau kalimatnya juga mengandung kata
   perbandingan.
2. Isyarat eksplisit (`@Berpikir`, `@thinking`, "pertimbangkan dengan
   matang") dan isyarat kuat ("kelebihan dan kekurangan", "pro dan
   kontra", "risiko dan manfaat", "keputusan terbaik", "bunga
   majemuk") selalu Mode Berpikir di NawakNgobrol.
3. Isyarat lemah ("bandingkan", "hitung", "sebaiknya … atau …") hanya
   Mode Berpikir bila prompt cukup kompleks: panjang, menyebut taruhan
   nyata (rumah, KPR, investasi, karier, cicilan, dan sejenisnya), atau
   hitungan non-trivial. Pertanyaan sepele seperti "Hitung 2+2 berapa?",
   "Bandingkan warna biru dan hijau, mana yang lucu?", dan "sebaiknya
   makan nasi atau mie malam ini?" tetap Mode Cepat.
4. Selain itu, Mode Cepat.

## Dispatch NawakNgobrol ke orchestrator

Prompt NawakNgobrol yang terpilih sebagai Mode Berpikir benar-benar
dijalankan di orchestrator, bukan hanya dilabeli. Keputusan dispatch
ada di `decideNgobrolDispatch` (`intentRouter.ts`) dan dipakai
`sendChatViaOmniRoute` (`omnirouteService.ts`):

- Prompt berisyarat Berpikir dikirim ke BFF `POST /orchestrator/run`
  dengan `executionMode: "thinking_agent"`, riwayat percakapan,
  `activeAgents`, `options`, dan `requiresApproval` dari
  `buildBffDispatchPayload`. Jawaban ditampilkan dengan label
  **Jalur Berpikir** dan langkah Planner → Specialist → QA Reviewer
  dari trace orchestrator.
- Chat ringan, mode tool eksplisit (gambar/video/riset/pdf/Studio dan
  sejenisnya), lampiran kode, dan permintaan generasi media tetap
  jalur chat/tool yang sudah ada.
- Bila orchestrator gagal atau mengembalikan output kosong, aplikasi
  jatuh kembali ke jalur chat yang sudah ada, bukan menampilkan error
  mentah.

## Kontrak lantai mode klien–server

Mode pilihan klien adalah **lantai**, bukan saran
(`resolveExecutionModeFloor` di `server/orchestrator.ts`):

- Server tidak pernah menurunkan mode klien diam-diam: klien
  `thinking_agent` tetap Berpikir walau deteksi lokal server ringan,
  dan klien `agentic_full` tetap Agentik.
- Server hanya boleh **menaikkan** mode untuk riset web, pembangunan
  NawakStudio, Nawak Clone, atau aksi berdampak tinggi (mis. deploy,
  hapus permanen, transfer, kirim email).
- Tanpa `executionMode` dari klien, deteksi lokal server berlaku
  seperti sebelumnya (payload lama tetap kompatibel).

BFF (`server/bffRouter.ts`) meneruskan `options` (`useMemory`,
`maxAgentLoops`), `activeAgents`, dan `requiresApproval` ke
orchestrator pada `/orchestrator/run` maupun `/orchestrator/stream`:

- `maxAgentLoops` dijepit ke anggaran mode (Cepat 1, Berpikir 3,
  Agentik 5); permintaan di atas anggaran tidak menaikkan loop.
- `options.useMemory: false` mematikan pengambilan memori opt-in untuk
  run itu; persetujuan memori pengguna tetap menjadi gerbang utama.
- `requiresApproval` (dari klien atau deteksi aksi berdampak tinggi di
  server) dilaporkan apa adanya di hasil dan trace: orchestrator hanya
  menyusun analisis/rencana dan menyatakan belum mengeksekusi aksi
  keluar sampai pengguna memberi persetujuan eksplisit.

NawakStudio mengirim `dispatchPayload.executionMode` apa adanya
(bukan hardcode), dengan `nawak_clone_11_stage` untuk pipeline clone.

## Cara Mode Berpikir berjalan

Mode Berpikir memakai jalur orkestrator yang sama dengan Mode Agentik —
Planner menyusun kerangka analisis, Ngobrol Specialist menyusun jawaban,
QA Reviewer memeriksa hasilnya — dengan dua batas:

- maksimal 3 loop, dan
- tidak menjalankan riset web atau eksekusi tool panjang. Bila tugas
  ternyata butuh data live atau pembangunan project, mode naik ke
  Mode Agentik.

Hasil orkestrator melaporkan `executionMode` dan
`requestedExecutionMode` apa adanya, dan BFF menerima nilai mode pada
`/orchestrator/run` maupun `/orchestrator/stream`.

## Hubungan dengan skill registry

`thinking_agent` adalah nilai sah pada `SkillExecutionMode` di
`web/src/data/skillRegistry.ts`, sehingga metadata
skill dapat memakainya. Saat ini belum ada skill bawaan yang menjadikannya
mode bawaan; pemilihan Mode Berpikir dilakukan router berdasarkan
isi permintaan, bukan berdasarkan skill yang aktif.

Pemeriksaan QA Reviewer dan cakupan eval luring dijelaskan di
[verifier-eval.md](verifier-eval.md).

## Presedensi intent

Satu urutan berlaku di klien (`intentRouter.ts`/`ngobrolRoute.ts`) dan
server (`reasoningEngine.ts`/`orchestrator.ts`):

1. Skill aktif / @mention eksplisit.
2. Media & tool eksplisit (video, gambar, PDF, ringkas, task_plan).
3. Riset web eksplisit.
4. Canvas/learning berisyarat kuat — lantai `thinking_agent` agar
   mendapat template draf/belajar dan verifier; learning lemah
   ("jelaskan konsep ... secara singkat") tetap `fast_agent`.
5. Isyarat Mode Berpikir.
6. Chat ringan.

Intent `canvas`/`learning` diproduksi heuristik dari bunyi prompt
(draf/artikel/surat; ajari/tutorial/kuis/latihan soal), diteruskan
klien → BFF (`intent`) → orchestrator untuk template dan instruksi
mode, dan tidak lagi dibuang dari tool mode efektif.
