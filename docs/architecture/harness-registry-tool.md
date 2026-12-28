# Harness NawakAi — Registry Tool, Loop Tool Tier 3, Compaction Konteks, Permission per Tool, Telemetry, Skill Registry (Tahap 1–6)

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

## Tahap 3 — compaction konteks percakapan panjang

`server/contextCompaction.ts` meringkas history yang melebihi ambang
(14 turn atau ±40 ribu karakter) secara ekstraktif dan deterministik
— tanpa panggilan LLM tambahan, jadi tanpa kuota dan tanpa latensi
provider, termasuk untuk NawakVoice cepat. Turn lama menjadi satu
turn ringkasan terstruktur (tujuan awal, keputusan yang sudah
diambil, fakta penting, pekerjaan belum selesai, sumber riset yang
pernah dipakai), lalu konteks ke model adalah ringkasan itu + turn
terbaru utuh. Di bawah ambang perilaku persis seperti sebelumnya.

Compaction berjalan di sanitasi history satu pintu
(`server/inputSanitize.ts`), jadi jalur chat/stream/orchestrator
sama-sama mendapatkannya; hub aplikasi eksternal tidak berubah.
Pasangan tool call/tool result tidak dipisah oleh batas ringkas,
hasil tool lama diprune menjadi URL sitasi saja, dan ringkasan
melewati redaksi PII/secret yang sama dengan kandidat backtest.
Trace orchestrator mencatat compaction terjadi (jumlah turn
diringkas, tanpa isi).

Batas jujurnya: ringkasan ekstraktif berbasis kata kunci dan skor
kalimat bisa kehilangan detail halus yang tidak tertangkap pola
itu. Ringkasan juga tidak disimpan persisten per percakapan —
dihitung ulang dari history yang dikirim klien tiap request.

## Tahap 4 — permission per tool di server

`server/toolPermission.ts` menilai setiap tool registry sebelum
executor jalan dengan aturan terurut action (id tool) + resource
(konteks tier/role/tenant/surface) + effect `allow`/`ask`/`deny`;
aturan terakhir yang cocok menang. Defaultnya aman dan tidak
permissive:

| Tool | Default | Keterangan |
|---|---|---|
| `riset-web` | allow | Baca-saja; loop Tier 3 tahap 2 tidak berubah |
| `buat-gambar` | ask | Berdampak, wajib persetujuan pengguna |
| `buat-dokumen` | ask | Berdampak, wajib persetujuan pengguna |
| `suara-tts` | ask | Berdampak (kuota suara), wajib persetujuan |
| `skill-mention` | ask | Berdampak (kuota chat), wajib persetujuan |
| `buat-video` | deny | Blueprint; tidak bisa dibuka aturan konteks mana pun |

Aturan konteks bawaan: tamu (`guest`) ditolak tool berdampak, Tier
0/1 ditolak tool berdampak lewat model, dan hub aplikasi eksternal
ditolak tool berdampak sampai fase aksi disetujui per tenant dibuka
(fondasi hub fase 3; belum ada aksi WargaKITA baru). Urutan eksekusi
satu pintu di `executeTool`: permission → validasi skema → status
executor → `guardCost`/kuota → executor. `deny` berhenti dengan error
terstruktur tanpa executor jalan; `ask` berhenti dengan status
approval-required terstruktur (tool, label, ringkasan dampak tanpa
isi input/PII, kuota) yang bisa ditampilkan klien nanti; persetujuan
yang sudah diberikan lewat gerbang Studio yang ada dihormati dan
tidak diminta dobel. Tool `deny` juga tidak ditawarkan ke model di
loop Tier 3. Diagnostics dan hub capabilities memuat efek permission
efektif per tool secara aditif; kontrak hub fase 1/1b/2 tidak
berubah. Trace loop tool mencatat keputusan permission (tool +
effect, tanpa isi).

Batas jujurnya: UI approval di klien/APK belum ada — status
approval-required baru terstruktur di server dan menyusul di bump
berikutnya. Executor gambar/dokumen/TTS/skill juga masih jalur lama;
permission registry baru mengikat jalur yang melewati registry.

## Tahap 5: ringkasan run persisten + cost accounting

Setiap run chat/orchestrator/hub dicatat sebagai ringkasan metadata
saja di `server/runTelemetry.ts`: waktu, surface/tier/branch,
provider+model, routeSource, iterasi loop tool + tool yang dipakai,
permission effect, compaction, QA status, latensi, token masuk/keluar
(laporan provider bila ada, selain itu estimasi karakter/4 yang
ditandai `tokens_estimated`), dan estimasi biaya (tier gratis = 0
dengan catatan, OpenAI gpt-4o-mini harga publik, selain itu tidak
diketahui). Tanpa prompt, jawaban, argumen tool, PII, atau secret.

Ringkasan disimpan ke tabel Supabase `harness_run_summaries`
(migration `012_harness_run_summaries.sql`, retensi 30 hari) secara
fire-and-forget; sebelum migration dijalankan pencatatan menjadi
no-op tercatat dan jawaban tidak pernah gagal karenanya. Diagnostics
terproteksi menampilkan agregat hari berjalan (run, token, estimasi
biaya per provider/model, QA degraded rate, loop tool) dan dry-run
readiness ready/warning/blocked per provider/tool tanpa memanggil
provider. Batasnya: agregat dibaca dari ring buffer in-memory hari
berjalan (hilang saat restart, data persistennya di Supabase), dan
token kebanyakan masih estimasi sampai provider melaporkannya.

## Tahap 6 — skill masuk registry (harness selesai 6/6)

`server/skillRegistry.ts` mendaftarkan 16 skill katalog bawaan di
registry yang sama dengan tool: id, label dan deskripsi Bahasa
Indonesia, surface, intent, mode bawaan, slug template, token
@mention bila ada, scope, kuota chat 1, status aktif, dan permission
default ask (tamu ditolak; hub eksternal hanya melihat subset yang
diizinkan scope tenant-nya). Metadata ringkas selalu terlihat —
diagnostics terproteksi memuat field `skills` beserta permission
efektifnya, hub capabilities memuat field aditif `skill_registry`
subset saja — tetapi instruksi lengkap skill hanya dimuat dari
template prompt saat skill dipilih eksplisit lewat @mention atau
skill aktif, bukan semua skill di setiap prompt. @BuatPrompt dan
@Wawancara tetap bekerja persis seperti sebelumnya, kini
diselesaikan lewat registry ini. Skill kustom pengguna masuk bentuk
registry yang sama dengan sanitasi: id/handle tidak bisa menimpa
skill bawaan, instruksi dibatasi, scope dikunci chat dan permission
ask sehingga tidak bisa membuka tool berdampak tanpa permission.

Dengan tahap ini harness NawakAi selesai 6/6: registry tool, loop
tool Tier 3, compaction konteks, permission per tool, ringkasan run
persisten + cost accounting, dan skill registry. Batas jujur yang
tersisa: executor gambar/dokumen/TTS/skill-mention masih jalur lama
di luar registry, UI approval klien belum ada, model Tier 3 baru
ditawari tool riset (belum memilih skill sendiri), dan katalog
klien web masih salinan metadata yang harus disinkronkan manual
bila skill berubah.

Yang sengaja tidak dibangun: tool shell/file lokal, swarm
multi-agent, plugin eksternal, dan MCP bebas — tidak relevan dan
berbahaya untuk BFF multi-pengguna NawakAi.
