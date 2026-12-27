# NawakAgent

Satu kesatuan agen NawakAi dengan tiga gigi eksekusi:

- **NawakAgent · Cepat** (`fast_agent`) — chat ringan.
- **NawakAgent · Berpikir** (`thinking_agent`) — banding, hitung, putuskan.
- **NawakAgent · Agentik** (`agentic_full`) — riset, Studio, tool.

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
