# Memory Consolidation Terjadwal + Retrieval Relevan — Fase 2

## Jadwal (dua jalur, keduanya opt-in)
1. **Trigger app (jalur utama ekstraksi):** setelah splash, bila toggle
   memori opt-in menyala dan ada sesi akun BFF terdaftar, app memanggil
   `POST /api/bff/v1/memory/consolidate` dengan `dueOnly: true`, maks
   1x/24 jam (due-check lokal per user + server). Yang dikirim hanya pesan
   user berpola eksplisit (ingat/nama/suka/selalu), maks 50 terakhir —
   bukan seluruh riwayat chat.
2. **Sweep server (pembersihan):** `server/memoryScheduler.ts` jalan
   best-effort 60 detik setelah startup lalu tiap 6 jam selama proses
   hidup, mengonsolidasi user consent-aktif yang due (dedupe/konflik/
   expiry). Matikan dengan env `MEMORY_CONSOLIDATION_SCHEDULER=off`.

Consent dicek ulang di server pada setiap konsolidasi: revoke = tidak
dibaca, tidak ditulis, tidak diekstrak. Hasil tetap tampil di
`GET /memory` dan bisa diedit/dihapus user.

## Retrieval relevan
`server/memoryRanking.ts`: stopword + stemming ringan Bahasa Indonesia,
sinonim terbatas (favorit≈suka, domisili≈tinggal, …), IDF antar-item user,
boost intent kategori, confidence + sourceCount, recency decay per kind,
item kedaluwarsa tidak pernah terambil, dan MMR agar duplikat nyaris
identik tidak memenuhi slot konteks. Ambang skor minimum menjaga query
tidak relevan tetap kosong.

## Migration
- `009_memory_consolidation_schedule.sql` (manual di Supabase SQL Editor)
  menambah `last_consolidated_at` ke `user_memory_consent`.
- Sebelum dijalankan: konsolidasi tetap jalan, due-check memakai cache
  in-process, penanda jadwal dilaporkan `storage: "memory"` jujur.

## Batas jujur
- Render free tidur saat idle: sweep server bukan cron terjamin tepat
  waktu; ia jalan saat proses bangun (chat/backtest harian ikut
  membangunkan). Trigger app menutup celah ekstraksi.
- Trigger app butuh sesi akun BFF terdaftar (sama seperti toggle memori
  saat ini); login Firebase saja belum cukup untuk memori BFF.
- Ranking lexical+sinonim; embedding semantik opsional mati-bawaan (lihat
  bagian Embedding hybrid); ekstraksi
  tetap berbasis aturan konservatif, belum LLM.
- Tidak ada self-modifying code; fase 3 (kegagalan/koreksi jadi dataset)
  tetap lewat PR + ACC.

## Embedding hybrid (optimasi tahap 2)
`server/memoryEmbedding.ts` menambah skor semantik opsional di atas ranking
lexical: query + item memory opt-in di-embed (OpenAI `text-embedding-3-small`
bila `OPENAI_API_KEY` ada, selain itu Gemini `gemini-embedding-001` bila
`GEMINI_API_KEY` ada; model bisa diganti `MEMORY_EMBEDDING_MODEL`), cosine
>= 0,62 dapat mengangkat item tanpa tumpang-tindih kata, skor di bawah itu
hanya boost kecil. Cache vektor in-process per hash teks (maks 500 entri).

Sengaja **mati secara bawaan** karena isi memory dikirim ke provider
embedding. Aktifkan hanya dengan env server `MEMORY_EMBEDDING_ENABLED=true`
(opsional `MEMORY_EMBEDDING_TIMEOUT_MS`, bawaan 1200 ms). Provider tidak
tersedia/gagal/timeout = `null` dan retrieval jatuh ke ranking lexical lama;
chat tidak pernah gagal karena embedding. Consent opt-in tetap dicek sebelum
retrieval, jadi user yang revoke tidak pernah di-embed.
