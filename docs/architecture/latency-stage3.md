# Latensi Tahap 3

Audit jalur jawaban menemukan dua penumpukan sebelum token pertama:

1. Pemilihan template otomatis dan retrieval memory opt-in berjalan berurutan
   di orchestrator padahal tidak saling bergantung. Kini paralel.
2. Rantai fallback planner LLM bisa menumpuk timeout provider
   (8+13+10+6 detik). Planner bersifat opsional karena fallback heuristik
   selalu tersedia, jadi timeout per provider dipangkas (maks 6 detik) dan
   total anggaran planner dibatasi 6 detik; provider berikutnya dilewati
   bila anggaran habis.

Batas jujur: latensi provider jawaban utama dan cold start Render tidak
berubah oleh tahap ini; target <2 detik token pertama belum terbukti dan
perlu pengukuran live setelah merge.
