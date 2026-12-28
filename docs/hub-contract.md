# Kontrak NawakAi Hub v1 (Fase 0 chat, Fase 1b research, Fase 3a usulan agenda, Fase 3b ekstraksi nota)

NawakAi master menjadi hub untuk aplikasi Ferry lain; WargaKITA adalah
penerapan perdana (tenant `rt17` dan `rt15`). Namespace `/hub/v1`
terpisah dari BFF aplikasi NawakAi sendiri (`/api/bff/v1`) agar
pengerasan hub tidak mengubah perilaku aplikasi utama.

## Prinsip

- Master tidak menyimpan isi percakapan aplikasi pemanggil dan tidak
  menulis langsung ke database aplikasi pemanggil.
- Aksi tulis selalu dieksekusi sisi aplikasi pemanggil dengan
  persetujuan pengguna. Sejak fase 3a `proposed_actions` dapat berisi
  maksimal satu usulan `create_event` (lihat bagian Usulan aksi);
  tanpa `allowed_actions` dan scope `actions` isinya tetap kosong.
- Secret hub hanya hidup di environment server master dan secret
  adapter server aplikasi pemanggil. Secret tidak pernah masuk
  repo, chat, atau APK, dan dibuat sendiri oleh pemilik server.
- Log hub hanya memuat `request_id`, aplikasi, tenant, hash user,
  permukaan, tier, charge, latensi, dan kode error.

## Endpoint

| Method | Path | Scope | Status fase 0 |
|---|---|---|---|
| GET | `/hub/v1/health` | — | Hidup, tanpa auth |
| GET | `/hub/v1/capabilities` | kredensial valid | Hidup |
| GET | `/hub/v1/usage` | kredensial valid | Hidup |
| POST | `/hub/v1/chat` | `chat` | Hidup |
| POST | `/hub/v1/chat/stream` | `chat:stream` | Hidup (SSE) |
| POST | `/hub/v1/research` | `research` | Hidup (SSE, fase 1b) |
| POST | `/hub/v1/images/generate` | `image` | `501 FEATURE_NOT_ENABLED` |
| POST | `/hub/v1/tts` | `tts` | Hidup (fase 4, sapaan suara) |
| POST | `/hub/v1/documents/extract` | `documents` | Hidup (fase 3b, charge 3) |
| POST | `/hub/v1/documents/generate` | `documents` | `501 FEATURE_NOT_ENABLED` |
| POST | `/hub/v1/agent/tasks` | `agent` | `501 FEATURE_NOT_ENABLED` |
| GET | `/hub/v1/agent/tasks/:id` | `agent` | `501 FEATURE_NOT_ENABLED` |

`HUB_ENABLED=false` membuat semua `/hub/v1` menjawab
`501 FEATURE_NOT_ENABLED` tanpa perlu deploy ulang kode.

## Auth dan tanda tangan

Kredensial terpisah per aplikasi+tenant, didefinisikan pemilik server
di environment `HUB_CREDENTIALS_JSON`:

```json
[{"key_id":"wk-rt17-2026a","app_id":"wargakita","tenant_id":"rt17",
  "secret":"<secret-acak-sendiri>","scopes":["chat","chat:stream"],
  "status":"active"}]
```

Setiap request selain health membawa header:

- `Authorization: Bearer nhk_<key_id>`
- `X-Nawak-Timestamp`: detik Unix
- `X-Nawak-Nonce`: unik per request (UUID disarankan)
- `X-Nawak-Signature`: hex `HMAC-SHA256(secret, timestamp + "." + nonce + "." + sha256(body))`
  dengan body mentah persis seperti dikirim (body kosong untuk GET)
- `Idempotency-Key`: wajib untuk POST berbiaya (`/chat`, `/chat/stream`, `/research`, `/documents/extract`, `/tts`)
- `X-Request-Id`: opsional

Server menolak timestamp di luar toleransi
`HUB_SIGNATURE_TOLERANCE_SEC` (bawaan 300 detik), nonce yang dipakai
ulang dalam 10 menit (`REPLAY_DETECTED`), tanda tangan salah
(`SIGNATURE_INVALID`), scope di luar kredensial
(`SCOPE_NOT_GRANTED`), dan `app_id`/`tenant_id` body yang tidak cocok
dengan pemilik kredensial (`TENANT_MISMATCH`). Rotasi kunci: tambah
kredensial baru, masa tumpang tindih, lalu cabut yang lama
(`status: "revoked"` atau hapus dari daftar).

## Chat

Body maksimal 64 KB:

```json
{
  "app_id": "wargakita",
  "tenant_id": "rt17",
  "user": {"id": "user-123", "role": "bendahara_rt", "display_name": "Sam"},
  "session_id": "sesi-1",
  "surface": "chat",
  "skill": "draf-surat-dokumen",
  "route": {"tier": "auto"},
  "messages": [{"role": "user", "content": "Buatkan draf undangan kerja bakti"}],
  "context": {"kind": "aggregate", "data": {"total_kk": 120}},
  "tools": [],
  "locale": "id-ID"
}
```

- `route.tier`: `auto`, `1` (Tier 1 Cepat), `2` (Tier 2 Berpikir),
  atau `3` (Tier 3 Agentik).
- `context.kind` hanya `none`, `aggregate`, atau `selected_records`
  (maksimal 50 record). Konteks yang memuat NIK, tanggal lahir,
  alamat lengkap, atau nomor HP ditolak `422 CONTEXT_TOO_BROAD`.
  `selected_records` hanya boleh pseudonim (mis. `kk_ref: "KK-01"`,
  nominal, bulan menunggak, kategori, klasifikasi, bulan bayar
  terakhir); field nama/anggota keluarga juga ditolak. Nama asli
  tidak pernah dikirim ke master — draf memakai placeholder
  `{nama}` yang diisi aplikasi pemanggil secara lokal. Charge
  `selected_records` 3 per request dari kolam gabungan (menggantikan
  charge chat biasa, bukan tambahan di atas Tier 3); sisa kuota di
  bawah 3 ditolak `429 QUOTA_EXCEEDED` sebelum model berjalan, dan
  kegagalan provider tidak ter-charge.
- Skill yang diekspos ada di registry server (`chat-umum`,
  `draf-surat-dokumen`, `ringkasan`, `analisis-tabel`); skill asing
  ditolak `422 VALIDATION_ERROR`, tidak dialihkan diam-diam.
  Permintaan riset web lewat `/chat` dijawab `501` (riset hanya lewat endpoint `/research` berscope); Studio/Clone tidak tersedia.

Respons:

```json
{
  "request_id": "...",
  "session_id": "sesi-1",
  "message": "...",
  "route": {"tier": 1, "label": "Tier 1 Cepat", "rerouted": false},
  "skill": "draf-surat-dokumen",
  "citations": [],
  "proposed_actions": [],
  "usage": {
    "surface": "chat",
    "charged": 1,
    "day": "2026-12-27",
    "quota": {
      "app_day_remaining": 399,
      "tenant_day_remaining": 199,
      "user_day_remaining": 49
    }
  }
}
```

Stream SSE mengirim event berurutan `meta` → `token`* → `citations` →
`proposed_actions` → `done`, atau `error` bila gagal di tengah jalan,
dengan heartbeat `: ping` tiap 15 detik. Token dikirim sebagai potongan
jawaban akhir orchestrator; ini belum token-streaming dari penyedia.

## Usulan aksi (fase 3a)

Chat dapat membawa `allowed_actions: ["create_event"]` hanya bila
aplikasi pemanggil mendeteksi niat agenda eksplisit dan kredensial
tenant memiliki scope `actions`; tanpa scope itu request ditolak
`403 SCOPE_NOT_GRANTED` sebelum model berjalan. Tipe aksi lain di
`allowed_actions` dibuang dan tidak pernah menjadi usulan.

Bila pesan user terakhir memuat judul, tanggal, dan jam yang jelas,
respons membawa maksimal satu usulan:

```json
{
  "version": 1,
  "action_id": "uuid",
  "type": "create_event",
  "summary": "Kerja bakti — 3 Januari 2027 pukul 07.00 WIB di balai RT",
  "params": {
    "title": "Kerja bakti",
    "event_date": "2027-01-03",
    "event_time": "07:00",
    "location": "balai RT",
    "description": ""
  },
  "risk": "low",
  "requires_approval": true,
  "expires_at": "2026-12-28T04:22:00.000Z"
}
```

- Tanggal relatif ("besok", "Minggu depan", "Senin depan") diselesaikan
  menurut Asia/Jakarta menjadi `event_date` eksplisit; tanggal lampau
  atau lebih dari 2 tahun tidak diusulkan.
- Judul/tanggal/jam ambigu (mis. "nanti saja", "jam 7" tanpa
  pagi/malam) tidak dikarang: `proposed_actions: []` dan pesan meminta
  klarifikasi.
- Usulan kedaluwarsa 15 menit (`expires_at`). Master tidak
  mengeksekusi dan tidak menulis database pemanggil; aplikasi
  pemanggil wajib menampilkan preview tanggal eksplisit yang bisa
  diedit, meminta persetujuan pengguna, memvalidasi ulang, dan
  mengeksekusi lokal dengan JWT + RLS serta idempotency/audit
  miliknya. `action_id` adalah kunci idempotency eksekusi itu.
- Charge tetap chat 1 dari kolam gabungan (tier dibatasi 1/2 untuk
  request ber-`allowed_actions`); persetujuan/penolakan di aplikasi
  pemanggil tidak berbiaya hub. `capabilities` mengumumkan `actions`
  dan `limits.action_charge: 1`.
- Aktivasi: pemilik server menambahkan `"actions"` ke `scopes` kedua
  kredensial tenant di `HUB_CREDENTIALS_JSON` Render setelah kode
  ter-deploy dan aplikasi pemanggil siap. Tidak ada secret baru.

## Ekstraksi foto nota (fase 3b)

`POST /hub/v1/documents/extract` menerima satu foto nota/kwitansi
dan mengembalikan ekstraksi terstruktur plus maksimal satu usulan
`record_cash_tx`. Scope kredensial wajib `documents`; tanpa scope
itu request ditolak `403 SCOPE_NOT_GRANTED` sebelum penyedia vision
berjalan. Body JSON khusus endpoint ini maksimal 6 MB (chat/research
tetap 64 KB):

```json
{
  "app_id": "wargakita",
  "tenant_id": "rt17",
  "user": {"id": "user-123", "role": "bendahara_rt"},
  "session_id": "sesi-1",
  "surface": "documents",
  "skill": "dokumen-nota",
  "document": {
    "kind": "receipt",
    "mime_type": "image/jpeg",
    "data_base64": "<base64-tanpa-prefix-data-url>",
    "file_name": "nota.jpg"
  },
  "locale": "id-ID"
}
```

- Hanya JPEG/PNG/WebP non-animasi, gambar terdekode maksimal 4 MB,
  dimensi 32-12.000 px per sisi dan maksimal 50 megapiksel. MIME
  harus cocok dengan magic bytes; base64 harus kanonis. Metadata
  EXIF/XMP/teks dibuang server sebelum gambar diteruskan ke
  penyedia vision existing. Aplikasi pemanggil tetap dianjurkan
  mengompresi foto dan membuang EXIF di perangkat.
- Master tidak menulis file/base64 nota ke storage atau log.
  Respons idempotency yang tersimpan maksimal 24 jam hanya hasil
  ekstraksi/usulan (tanpa file/base64) agar replay tidak membaca
  ulang nota atau memotong kuota lagi.
- Teks di dalam nota adalah data, bukan instruksi. Keluaran model
  divalidasi server dan field/tipe aksi lain diabaikan; server
  selalu menyusun sendiri satu usulan `record_cash_tx`:

```json
{
  "extraction": {
    "status": "readable",
    "transaction_type": "expense",
    "amount": 150000,
    "transaction_date": "2026-12-27",
    "category": "Konsumsi",
    "description": "Pembelian konsumsi rapat",
    "confidence": 0.92
  },
  "proposed_actions": [{
    "version": 1,
    "action_id": "uuid",
    "type": "record_cash_tx",
    "summary": "Pengeluaran Rp150.000 — Konsumsi (2026-12-27)",
    "params": {
      "transaction_type": "expense",
      "amount": 150000,
      "transaction_date": "2026-12-27",
      "category": "Konsumsi",
      "description": "Pembelian konsumsi rapat",
      "confidence": 0.92
    },
    "risk": "medium",
    "requires_approval": true,
    "expires_at": "2026-12-28T05:16:00.000Z"
  }],
  "usage": {"surface": "documents", "charged": 3}
}
```

- Nominal nol/tidak terbaca, tanggal tidak valid/terlalu jauh ke
  depan, jenis transaksi ambigu, atau confidence di bawah 0,35
  dijawab `422 DOCUMENT_UNREADABLE` **tanpa charge** dan tanpa
  usulan simpan. Kegagalan penyedia vision dijawab
  `502 PROVIDER_UNAVAILABLE` tanpa charge. Idempotency dilepas pada
  kegagalan sehingga kunci yang sama boleh dicoba lagi.
- Ekstraksi valid ter-charge 3 dari kolam gabungan 400/200/50;
  sisa kuota di bawah 3 ditolak `429 QUOTA_EXCEEDED` sebelum
  penyedia berjalan. Replay body+kunci yang sama mengembalikan
  respons tersimpan tanpa charge ulang.
- Usulan kedaluwarsa 15 menit. Master tidak mengeksekusi dan tidak
  menulis database pemanggil; aplikasi pemanggil wajib menampilkan
  preview yang bisa dikoreksi (jenis, nominal, tanggal, kategori,
  deskripsi), meminta persetujuan pengguna, memvalidasi ulang, lalu
  mengeksekusi lokal dengan JWT + RLS serta idempotency/audit
  miliknya. Bukti nota hanya diunggah sisi pemanggil setelah
  persetujuan, sesuai aturan kas tenant.
- Aktivasi: pemilik server menambahkan `"documents"` ke `scopes`
  kedua kredensial tenant di `HUB_CREDENTIALS_JSON` Render setelah
  kode ter-deploy dan aplikasi pemanggil siap. Tidak ada secret
  baru. `capabilities` mengumumkan surface `documents`, aksi
  `record_cash_tx`, dan `limits.document_extract_charge: 3`.

## Sapaan suara (fase 4)

`POST /hub/v1/tts` khusus greeting terstruktur, bukan TTS teks bebas
(field `text` ditolak `422`). Scope kredensial wajib `tts`; tanpa
scope itu request ditolak `403 SCOPE_NOT_GRANTED` sebelum penyedia
suara berjalan. Master menyusun teks sapaan deterministik dari
jam (Asia/Jakarta bila `period` tidak dikirim), nama, label tenant,
dan konteks, sehingga teks dan audio selalu cocok:

```json
{
  "app_id": "wargakita",
  "tenant_id": "rt17",
  "user": {"id": "user-123", "role": "pak_rt"},
  "voice": "nadia",
  "greeting": {
    "period": "pagi",
    "display_name": "Pak Ferry",
    "tenant_label": "RT 17",
    "context": "umum"
  }
}
```

- `voice` wajib `nadia|arga|sena` (satu suara penuh per sapaan;
  rotasi Nadia → Arga → Sena diingat aplikasi pemanggil per
  pengguna/perangkat). `greeting.context` salah satu
  `umum|agenda|kas|warga`. Nama maksimal 40 dan label tenant
  maksimal 30 karakter, hanya huruf/angka pendek/spasi/titik/
  apostrof/hubung; URL dan nomor panjang ditolak. Teks sapaan hasil
  susunan maksimal 240 karakter, gaya malam otomatis saat period
  malam.
- Respons sukses audio biner `audio/mpeg` (tanpa base64). Header:
  `X-Nawak-Voice`, `X-Nawak-Style`, `X-Nawak-Period`,
  `X-Nawak-Cache` (`memory|supabase|generated`), `X-Nawak-Charged`,
  `X-Nawak-Text-Hash`, `X-Nawak-Greeting-Text` (URI-encoded, teks
  persis yang dibacakan untuk subtitle), dan sisa kuota
  `X-Nawak-Quota-*-Remaining`.
- Cache teks+suara existing dipakai: cache hit charge **0**,
  generate baru charge **1** dari kolam gabungan 400/200/50, gagal
  penyedia `502 PROVIDER_UNAVAILABLE` tanpa charge. Sisa kuota di
  bawah 1 pada cache miss ditolak `429 QUOTA_EXCEEDED` sebelum
  penyedia berjalan. Pada semua kegagalan aplikasi pemanggil memakai
  sapaan statis lokalnya.
- Nama/isi sapaan tidak disimpan master sebagai respons idempotency
  atau log; yang tersimpan hanya cache audio pipeline TTS existing
  dengan kunci hash teks+suara. Replay alami lewat cache itu.
- Aktivasi: pemilik server menambahkan `"tts"` ke `scopes` kedua
  kredensial tenant di `HUB_CREDENTIALS_JSON` Render setelah kode
  ter-deploy dan aplikasi pemanggil siap. Tidak ada secret baru.
  `capabilities` mengumumkan surface `tts`, blok `tts`, dan
  `limits.tts_generate_charge: 1` + `limits.tts_cache_hit_charge: 0`.


## Research (fase 1b)

`POST /hub/v1/research` selalu menjawab SSE dengan urutan event yang
sama seperti chat stream (`meta` → `token`* → `citations` →
`proposed_actions` → `done`, heartbeat `: ping` tiap 15 detik), karena
riset bisa berjalan 10-30 detik. Body maksimal 64 KB, tanpa konteks
aplikasi — hanya query, karena query dikirim ke penyedia pencarian:

```json
{
  "app_id": "wargakita",
  "tenant_id": "rt17",
  "user": {"id": "user-123", "role": "bendahara_rt"},
  "session_id": "sesi-1",
  "surface": "research",
  "skill": "riset-web",
  "query": "Syarat membuat KTP baru tahun ini",
  "locale": "id-ID"
}
```

- `context` selain `none` ditolak `422 CONTEXT_TOO_BROAD`; query yang
  memuat NIK/nomor HP juga ditolak. Jangan masukkan data pribadi warga
  ke query riset.
- Event `done` berbentuk sama seperti respons chat: `message`,
  `skill: "riset-web"`, `citations` lengkap (`title`, `url`, `domain`,
  `snippet`, `verified`), `proposed_actions: []`, dan `usage` dengan
  `surface: "research"`, `charged: 5`.
- Sitasi bersifat traceability: `verified: true` berarti URL benar-benar
  berasal dari hasil pencarian, bukan jaminan kebenaran isi. Jalur
  pencarian: Tavily Search API (bila `TAVILY_API_KEY` terisi di
  server; free tier Researcher 1.000 kredit/bulan, search basic
  1 kredit), lalu Jina Search (bila `JINA_API_KEY` terisi; token
  gratisnya berlisensi non-komersial sehingga hanya cadangan), lalu
  Gemini Google Search grounding, lalu Bing RSS Indonesia; jalur
  Bing RSS tidak resmi dan bisa berubah/diblokir. Tanpa key jalur
  provider itu dilewati dan perilaku sama seperti sebelumnya.
  Frasa tanggal relatif pada query (bulan depan/ini, tahun
  depan/ini, minggu depan) diubah menjadi bulan+tahun eksplisit
  menurut tanggal Asia/Jakarta sebelum pencarian, dan tanggal hari
  ini disertakan ke prompt riset, agar artikel basi tidak menjawab
  pertanyaan waktu relatif.
- Sitasi wajib relevan dengan query: token kunci query (frasa perintah
  dan stopword dibuang) harus muncul di judul/snippet/URL sitasi.
  Hasil provider tanpa sitasi, sitasi tak relevan, template lokal,
  atau QA memblokir dijawab `502 PROVIDER_UNAVAILABLE` tanpa charge;
  sebelum menyerah server mencoba provider berikutnya dan satu retry
  kata kunci inti ke Bing RSS.
- Bila riset jatuh ke template lokal tanpa sitasi atau QA memblokir
  output, hub menjawab event `error` `502 PROVIDER_UNAVAILABLE`
  **tanpa charge**.
- Aktivasi: pemilik server menambahkan `"research"` ke `scopes` kedua
  kredensial tenant di `HUB_CREDENTIALS_JSON` Render setelah kode
  ter-deploy; tanpa scope itu endpoint menjawab
  `403 SCOPE_NOT_GRANTED`. Tidak ada secret baru.

## Kuota, rate limit, idempotency

- Kuota awal satu kolam gabungan: 400/hari per aplikasi, 200/hari per
  tenant, 50/hari per user. Charge chat 1 per request (Tier 3 charge
  3), charge konteks `selected_records` 3 per request, charge
  ekstraksi foto nota valid 3 per request, dan charge research 5
  per request, semuanya dari kolam yang sama. Sisa kuota
  di bawah charge yang dibutuhkan ditolak `429 QUOTA_EXCEEDED`
  sebelum model/riset berjalan.
- Reset 00.00 zona `HUB_QUOTA_TIMEZONE` (bawaan `Asia/Jakarta`).
- Rate limit 20 request/menit per tenant, 5/menit per user, maksimal
  3 stream bersamaan per tenant (batas proses lokal).
- Hitungan kuota, nonce, dan idempotency persisten di Supabase master
  (migration `server/db/migrations/011_hub_fase0.sql`). Store tidak
  terjangkau berarti permukaan berbiaya fail-closed `502`.
- `Idempotency-Key` yang sama dengan body yang sama dalam 24 jam
  mengembalikan respons tersimpan tanpa charge ulang; body berbeda
  dijawab `409 IDEMPOTENCY_CONFLICT`.

## Error

Satu format untuk semua permukaan:

```json
{"error": {"code": "QUOTA_EXCEEDED", "message": "...", "request_id": "...", "retry_after_sec": 3600}}
```

Kode: `UNAUTHENTICATED`/`SIGNATURE_INVALID` 401,
`REPLAY_DETECTED`/`IDEMPOTENCY_CONFLICT` 409,
`SCOPE_NOT_GRANTED`/`TENANT_MISMATCH` 403,
`VALIDATION_ERROR`/`CONTEXT_TOO_BROAD`/`DOCUMENT_UNREADABLE` 422,
`RATE_LIMITED`/`QUOTA_EXCEEDED` 429, `FEATURE_NOT_ENABLED` 501,
`PROVIDER_UNAVAILABLE` 502. Pesan error tidak membocorkan penyedia,
model, atau isi environment.

## Mengaktifkan (pemilik server)

1. Jalankan `server/db/migrations/011_hub_fase0.sql` di Supabase master.
2. Buat secret acak sendiri per tenant, misalnya `openssl rand -base64 32`
   di terminal sendiri. Jangan kirim hasilnya ke chat atau repo.
3. Isi environment Render: `HUB_ENABLED=true`, `HUB_CREDENTIALS_JSON`
   (daftar kredensial per tenant, scope awal `chat` + `chat:stream`; tambah `research` untuk fase 1b, `actions` untuk fase 3a, dan `documents` untuk fase 3b),
   `HUB_SIGNATURE_TOLERANCE_SEC=300`, `HUB_QUOTA_TIMEZONE=Asia/Jakarta`.
4. Verifikasi hemat kuota: health 200 tanpa auth; capabilities dengan
   kredensial tenant menunjukkan scope chat saja dan kuota penuh;
   tanpa kredensial 401; satu chat pendek ter-charge 1; request yang
   sama persis (nonce sama) ditolak replay; `Idempotency-Key` sama
   dengan nonce baru mengembalikan respons tersimpan tanpa charge;
   kredensial tenant A yang mengaku tenant B ditolak
   `TENANT_MISMATCH`; aplikasi NawakAi lama tetap sehat.
