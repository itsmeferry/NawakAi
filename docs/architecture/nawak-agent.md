# NawakAgent

Satu kesatuan agen NawakAi dengan empat tier eksekusi:

- **NawakAgent · Tier 0 Balasan Instan** — sapaan/balasan ringan tanpa timeline/tugas.
- **NawakAgent · Tier 1 Cepat** (`fast_agent`) — chat ringan.
- **NawakAgent · Tier 2 Berpikir** (`thinking_agent`) — banding, hitung, putuskan.
- **NawakAgent · Tier 3 Agentik** (`agentic_full`) — riset, Studio, tool.

Halaman **NawakAgent** (sebelumnya Tugas & Agen) adalah pusat tugas hidup.
Tugas tidak dibuat manual dan tidak ada data contoh: tugas lahir otomatis
dari event nyata NawakNgobrol (kompleks/@skill/tool/lampiran; sapaan
Tier 0 tidak dibuatkan tugas), generate/edit NawakStudio, dan perintah
tugas NawakVoice. Status mengikuti lifecycle asli: antre, merencana,
berjalan, perlu persetujuan, selesai, gagal, dibatalkan.

Aksi bersifat nyata: Setujui menjalankan eksekusi yang tertahan di gate,
Jalankan ulang men-dispatch ulang prompt asli, Batalkan meng-abort
generasi aktif. Bila generasi tidak terhubung ke sesi aktif, aplikasi
mengatakannya jujur alih-alih pura-pura berhenti.

Tugas tersimpan lokal per UID (tugas tanpa owner hanya terlihat sebelum
login). Nawak Clone berjalan sebagai tugas Studio nyata; timer simulasi
11 tahap sudah dihapus.

## Route satu pintu

Alur resmi mengikuti poster workflow: NawakNgobrol/NawakStudio/NawakVoice
masuk ke NawakAgent (Tier 0 balasan instan; Tier 1 Cepat/Tier 2 Berpikir/Tier 3 Agentik),
lalu semua eksekusi lewat BFF satu pintu sebelum bercabang ke Agentic Loop,
NawakImage (BFF ke Cloudflare), NawakVideo (BFF; blueprint/adapter selama
provider render belum terkonfigurasi), riset, dan dokumen. Hasil melewati
QA verifier sebelum selesai; revisi kembali ke NawakAgent.

Kontrak metadata route yang sama dipakai klien (`agentRoute.ts`) dan server
(`server/agentRoute.ts`): permukaan, tier, cabang, `via: bff`, endpoint
turunan cabang, dan label UI. Server mensanitasi enum dan meng-echo route;
label bebas/endpoint karangan klien tidak dipercaya. Fallback eksekusi
langsung di luar BFF pada Studio/Voice dihapus: bila BFF tidak terjangkau,
hasilnya error/fallback lokal yang dilabeli jujur.


Gerbang persetujuan: tugas Studio berisiko tinggi lahir `Waiting for approval`;
autorun, kirim manual, dan regenerate tidak menjalankannya sebelum Setujui
eksplisit di NawakAgent. Destination `STUDIO` dari routing deterministik maupun
refine planner menjadi handoff proyek Studio nyata. Stream Studio/Voice memakai
helper BFF ber-auth (token + refresh sekali saat 401); health Settings membaca
health BFF, bukan endpoint gateway langsung.
