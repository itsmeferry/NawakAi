# Harness NawakAi — Registry Tool Satu Pintu (Tahap 1)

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

## Yang belum (tahap berikutnya)

- **Tahap 2:** loop tool Tier 3 Agentik saja — model boleh memanggil
  tool dari registry (mulai `riset-web` baca-saja) maks 3–5 iterasi
  dalam anggaran loop yang ada, hasil tool kembali ke model, QA
  verifier tetap gerbang akhir. Tier 1/2 dan NawakVoice tidak
  disentuh agar latensi aman. Loop tool ini **belum live** pada
  tahap 1.
- **Tahap 3:** context compaction untuk percakapan panjang.
- **Tahap 4:** permission per tool dan approval keras di server.
- **Tahap 5:** trace persisten dan accounting biaya per request.
- **Tahap 6:** skill/@mention masuk registry yang sama sebagai tool.

Yang sengaja tidak dibangun: tool shell/file lokal, swarm
multi-agent, plugin eksternal, dan MCP bebas — tidak relevan dan
berbahaya untuk BFF multi-pengguna NawakAi.
