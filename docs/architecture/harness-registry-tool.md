# Harness NawakAi — Registry Tool dan Loop Tool Tier 3 (Tahap 1–2)

BFF NawakAi adalah harness-nya NawakAgent: model LLM adalah otaknya,
sedangkan BFF menyediakan routing provider, konteks, memory opt-in,
aturan/izin, quota, QA verifier, dan kemampuan eksekusi (tool).
Audit 2026-12-28 menilai harness ini ±65% lengkap; gap terbesarnya
adalah tool yang tersebar per cabang tanpa registry satu pintu dan
tanpa function calling.

## Tahap 1 (dokumen ini)

`server/toolRegistry.ts` mendaftarkan kemampuan BFF dalam satu
inventaris dengan metadata seragam: id, label dan deskripsi Bahasa
Indonesia, skema input JSON-schema-like yang siap function calling,
scope, jenis dan biaya kuota, flag baca-saja, dan flag approval.

Status tool dinyatakan jujur:

| Tool | Status | Keterangan |
|---|---|---|
| `riset-web` | aktif | Terhubung ke executor riset web yang ada, baca-saja, kuota riset 1 |
| `buat-gambar` | terdaftar | Pipeline NawakImage ada di jalur lama, executor registry belum disambungkan |
| `buat-dokumen` | terdaftar | Generator dokumen ada di jalur lama, executor registry belum disambungkan |
| `suara-tts` | terdaftar | Pipeline TTS NawakVoice ada di jalur lama, executor registry belum disambungkan |
| `skill-mention` | terdaftar | Skill katalog/@mention ada, executor registry belum disambungkan |
| `buat-video` | blueprint | Render NawakVideo belum live menunggu provider |

API internalnya: `listTools()`, `getTool(id)`,
`validateToolInput(tool, input)`, dan
`executeTool(id, input, ctx)` dengan pagar validasi skema, flag
approval, dan `guardCost` yang sudah ada. Tool yang belum terhubung
executor-nya gagal jujur 501, tidak pernah diam-diam dianggap
berhasil. Error executor tidak diteruskan detailnya agar secret/PII
tidak bocor.

Inventaris yang sama dibaca diagnostics terproteksi
(`/diagnostics/llm`, field `tools`) dan hub capabilities
(field `tools`, aditif; kontrak hub lama untuk aplikasi eksternal
tidak berubah).

## Tahap 2 — loop tool Tier 3 riset saja

`server/toolLoop.ts` menjalankan loop tool khusus Tier 3 Agentik
intent riset: model ditawari hanya `riset-web` dari registry
(function calling), maks 3 panggilan tool, hasil tool (ringkasan +
sitasi bernomor) kembali ke model, dan langkah terakhir tool dicabut
agar model menjawab/merangkum dengan penanda sitasi `[n]`. Eksekusi
selalu lewat `executeTool` registry sehingga validasi skema,
`guardCost`/kuota riset, dan flag approval tetap berlaku; riset yang
sama tidak di-charge dobel pada iterasi perbaikan QA.

Pagar loop: batas iterasi, deteksi doom-loop untuk panggilan identik
berulang, anggaran waktu total 90 detik, dan trace langkah tool di
trace orchestrator (nama tool, iterasi, status — tanpa isi prompt).
Provider OpenAI-compatible (Groq, OpenRouter, Requesty, Cloudflare,
OpenAI) dan Gemini menerima definisi tool yang sama; provider yang
gagal atau tidak mendukung tool calling dilewati ke provider
berikutnya. Bila tidak ada provider yang menjawab tool-aware atau
model memilih tidak memanggil tool, jalur jatuh ke riset
deterministik lama — tidak gagal total. Kuota riset habis dijawab
jujur tanpa melewati pagar.

Tier 0/1/2, Studio, NawakVoice cepat, dan hub WargaKITA tidak
berubah perilaku. Stream orchestrator memakai hasil akhir yang sama
(loop tool berjalan sebelum event selesai dikirim), jadi tidak ada
delta token selama loop tool berjalan.

## Yang belum (tahap berikutnya)

- **Tahap 3:** context compaction untuk percakapan panjang.
- **Tahap 4:** permission per tool dan approval keras di server.
- **Tahap 5:** trace persisten dan accounting biaya per request.
- **Tahap 6:** skill/@mention masuk registry yang sama sebagai tool.

Yang sengaja tidak dibangun: tool shell/file lokal, swarm
multi-agent, plugin eksternal, dan MCP bebas — tidak relevan dan
berbahaya untuk BFF multi-pengguna NawakAi.
