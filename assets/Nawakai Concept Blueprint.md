# NawakAi — Konsep Lengkap, Palet Resmi, Multi-Platform & Blueprint Sistem (Phase 02 — Unified Spec)

> **Package:** `com.nawakai.fsw` | **Target Versi:** `v0.2.0` (`versionCode = 2`)  
> **Platform:** Android 17 (HP & Foldable), iPad / Tablet, & Laptop / PC Web PWA  
> **Otak & Gateway:** [itsmeferry/agent-itsmefsw](https://github.com/itsmeferry/agent-itsmefsw) (OmniRoute v3.6.1)  
> **Repositori UI:** [itsmeferry/NawakAi](https://github.com/itsmeferry/NawakAi)

---

## 1. Identitas, Karakter & Tagline Resmi

* **Nama Aplikasi:** NawakAi (*"Nawak"* = Kawan/Teman dalam bahasa Walikan Malang)
* **Tagline Resmi (Opsi 2):** *"Satu Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepat!"*
* **Deskripsi Produk:**
  Terinspirasi dari kata *"Nawak"* (Kawan), NawakAi hadir sebagai sobat digital lintas perangkat yang ramah, humble, ceria, lucu, dan gemesin, namun dibekali otak paralel multi-provider untuk menuntaskan ide, coding, dan eksperimen AI Studio secara bersih, cepat, dan minimalis.
* **Kepribadian Maskot & Tone Suara:**
  * **Humble & Bersahabat:** Menyapa pengguna layaknya teman akrab (*"Halo Nawak!"*), tidak kaku atau menggurui.
  * **Fun, Ceria & Funny:** Menyisipkan humor ringan saat kondisi santai, tetapi tetap akurat dan ringkas saat membantu tugas teknis.
  * **Identitas Visual:** Menggunakan ikon maskot *Aurora Blob* resmi dari `assets/launcher` di repositori `itsmeferry/NawakAi` dengan dukungan penuh `<adaptive-icon>` dan `<monochrome>` Android 17.

---

## 2. Sistem Desain Terpadu (Mengacu pada `12-Clean-Home-Launcher-Palette`)

Seluruh layar NawakAi disatukan dalam gaya **Fresh, Clean, Minimalis** ala Google Gemini dengan menerapkan **Official Launcher Palette** secara konsisten di semua menu dan platform:

| Token Warna | Peran Semantik | Penerapan di UI NawakAi |
| :--- | :--- | :--- |
| **Pearl** | Latar belakang utama (*Clean Surface*) | Kanvas utama yang bersih, lapang (*generous whitespace*), dan nyaman dibaca |
| **Aurora Ink** | Teks utama, ikon aktif, & *Dark Rail* | Judul, isi chat, dan sidebar gelap di mode Gelap |
| **Rose** | Aksen primer & tombol aksi utama | Pill `Obrolan` / `Studio` aktif, tombol Kirim (`↑`), toggle aktif, & `+ Percakapan baru` |
| **Aurora Pink** | Aksen lembut & highlight kartu | *User chat bubble* lembut, kartu tahap `01`, & *glow* maskot |
| **Violet** | Aksen sekunder & mode `Studio` | Indikator `NawakStudio`, kartu tahap `02`, & label `Gemini 2.5 Pro` |
| **Sky** | Aksen info, latensi, & Android 17 | Chip latensi (`142ms`), kartu tahap `03`, & `Handoff API` |

### 2.1 Aturan Mode Switcher & Navigasi
* **Pill Switcher Bawah (Di atas Input Box):** **Hanya berisi 2 opsi: `Obrolan` | `Studio`**.
* **Navigation Drawer / Sidebar:** Menampung menu lengkap (`+ Percakapan baru`, `Obrolan`, `NawakStudio`, `Workspace`, `Explore skills`, `OmniBrain`, `History`, `Settings`) serta **History Search** percakapan.

---

## 3. Peta Lengkap 16 Mockup (Sesuai Daftar Pengembangan)

| No | File Mockup | Cakupan & Detail Tampilan |
| :--- | :--- | :--- |
| **01** | `01-Home-HP-Obrolan.jpg` | **Home (Terpisah) & Mode `Obrolan`:** Top bar bersih, sambutan + tagline, kartu langkah 01–03, badge latensi OmniRoute, dan switcher `Obrolan \| Studio`. |
| **02** | `02-Navigation-Drawer-Standalone.jpg` | **Menu Navigation Drawer (Terpisah):** Tampilan utuh panel navigasi bersih (`+ Percakapan baru`, 7 menu utama, daftar *Terbaru*, footer `itsmefsw • v0.2.0 • API 37`). |
| **03** | `03-Home-Plus-Navigation-Drawer.jpg` | **Home + Navigation Drawer (Gabungan):** Drawer terbuka 80% di atas layar Home yang meredup 20%. |
| **04** | `04-Drawer-History-Search.jpg` | **History Search di Navigation Drawer:** Kolom `Cari percakapan...`, filter chip (`Semua`, `Obrolan`, `Studio`, `Pin`), dan riwayat `Hari Ini` / `Minggu Ini`. |
| **05** | `05-Home-iPad-Tablet.jpg` | **Home di iPad / Tablet:** Persistent Sidebar di kiri + area chat lapang di kanan + switcher `Obrolan \| Studio`. |
| **06** | `06-Home-Laptop-PC-Desktop.jpg` | **Home di Laptop / PC Desktop:** 3-Zona (*Sidebar* + *Center Chat* + *Right Collapsible NawakStudio & OmniBrain Inspector*). |
| **07** | `07-Home-Foldable-2Pane.jpg` | **Home di Foldable (Unfolded 2-Pane):** Navigation Rail + Panel `Obrolan` (`Obrolan \| Studio`) di kiri & `NawakStudio` (*Parallel 3-Agent*) di kanan. |
| **08** | `08-MultiPlatform-All-Devices.jpg` | **Showcase Lintas Platform:** Perbandingan langsung HP, Foldable, iPad, dan Laptop/PC dalam satu kanvas. |
| **09** | `09-Home-Chat-Studio.jpg` | **Home Chat `NawakStudio`:** *System Instruction*, slider `Temperature`/`Top-P`, `JSON Schema`, `Grounding`, tombol `Run 3 Agents Parallel`, & switcher `Obrolan \| Studio`. |
| **10** | `10-Settings-Tema-Lengkap.jpg` | **Menu Settings & Pilihan Tema:** Pemilih bahasa (`ID \| EN \| JV`), 5 palet ikon launcher (`Dinamis`, `Aurora Pink`, `Rose`, `Violet`, `Sky`), `Terang \| Gelap \| Otomatis`, `Kaca \| Solid`, plus `Kepribadian`, `OmniBrain`, & `Android 17`. |
| **11** | `11-Workspace.jpg` | **Workspace:** Daftar proyek aktif (`WargaKITA`, `NawakAi Phase 02`, `Konten Horor`) dengan badge palet launcher & daftar *Prompt Tersimpan* (`Jalankan di Studio ↗`). |
| **12** | `12-Workspace-Skills.jpg` | **Workspace Skills:** Filter kategori (`Semua`, `Aktif (3)`, `Coding`, `Kreatif`) dan 5 kartu skill modular dengan toggle Rose (*Malang Slang Buddy*, *Kotlin Architect*, *OmniRoute Helper*, dll.). |
| **13** | `13-Onboarding-Welcome.jpg` | **Onboarding:** Maskot dengan *Aurora glow*, tagline resmi, pilih karakter awal (`Humble & Ramah`, `Ceria & Funny`, `Mode Serius Studio`), serta tombol `Mulai Ngobrol` & `Hubungkan OmniRoute`. |
| **14** | `14-Voice-Live-Siri-Style.jpg` | **Voice Live (Simple Siri-Style):** Bingkai cahaya Aurora lembut di tepi layar, transkrip langsung bersih, orb maskot NawakAi di bawah (*"Aku dengerin, Nawak..."*), dan hanya 2 tombol minimal (Mute & `✕`). |
| **15** | `15-OmniBrain-Gateway.jpg` | **Fitur Tambahan — `OmniBrain`:** Panel kontrol `agent-itsmefsw` (`API Key Rotator` + tombol `Putar Key`, *Auto-Combo 6-Factor*, `Circuit: CLOSED`, & `25 MCP Tools`). |
| **16** | `16-Android17-Bubble-LiveUpdate-Foldable.jpg` | **Fitur Tambahan — Ekosistem Android 17:** *App Bubble* mengambang dengan maskot, *Live Updates (`ProgressStyle`)* di status bar, & *Foldable 2-Pane*. |

---

## 4. Workflow & Sistem Kerja NawakAi Secara Detail

### 4.1 Alur Kerja End-to-End (Request Lifecycle)
1. **Input Capture (UI Layer):** Pengguna mengetik di `Obrolan` / `Studio`, berbicara di `NawakLive` (Siri-style), atau mengetuk `App Bubble`.
2. **Context & Persona Assembler:** Menggabungkan *Kepribadian* (`Humble`, `Fun`, `Ceria`, `Funny`) + *Workspace Skills* aktif + *Project Context* dari `Workspace` + memori lokal (Room/IndexedDB) & cloud (Firestore).
3. **Gateway Discovery (Hybrid LAN / Cloud):** Memprioritaskan server `agent-itsmefsw` di **LAN/Termux** (izin *Local Network Access* Android 17) saat satu jaringan, atau otomatis fallback ke **Cloud VPS**.
4. **Smart Routing (`agent-itsmefsw`):** `intentClassifier.ts` mengklasifikasikan tugas, lalu **Auto-Combo (`combo.ts`)** menghitung skor 6 faktor:
   $$\text{Score} = 0.25(\text{Health}) + 0.20(\text{Quota}) + 0.20(\text{CostInv}) + 0.15(\text{LatencyInv}) + 0.10(\text{TaskFit}) + 0.10(\text{Stability})$$
5. **API Key Rotation & Konkurensi (`apiKeyRotator.ts`):** Rotasi *in-memory round-robin* antara `primaryKey` dan `extraApiKeys[]`, dijaga oleh `rateLimitSemaphore.ts`, *anti-thundering herd mutex*, dan *deduplication cache*.
6. **Circuit Breaker & Fallback (`circuitBreaker.ts`):** Jika provider error/rate-limit, status berpindah ke `OPEN` dan request dialihkan ke cadangan secara instan tanpa memutus konteks (*Context Relay* `<omniModel>`).
7. **SSE Streaming & Persistence:** Balasan mengalir real-time ke UI disertai badge model/latensi, lalu disimpan ke Room/IndexedDB dan Firestore.

### 4.2 Workflow Fitur Baru & Perubahan Spesifik
* **Workflow History Search di Navigation Drawer (`04`):**
  1. Pengguna membuka Drawer (`02` / `03`) dan mengetik kata kunci di bar `Cari percakapan...`.
  2. Pencarian berjalan *instant local-first* di **Room / IndexedDB** (< 30ms) sambil menyinkronkan indeks **Firestore** di latar belakang.
  3. Filter chip (`Semua`, `Obrolan`, `Studio`, `Pin`) memfilter berdasarkan metadata tipe sesi.
* **Workflow Voice Live Siri-Style (`14`):**
  1. Ketuk ikon Mic / tahan tombol daya (Assistant Role) → layar masuk ke overlay **NawakLive** dengan aura *Aurora Pink-Violet-Sky* di tepi layar.
  2. Audio diproses *streaming* dengan *Voice Activity Detection (VAD)* → transkrip muncul di tengah layar → dikirim ke OmniRoute (`p2c` low-latency) → NawakAi menjawab dengan suara ramah.
* **Workflow Workspace & Workspace Skills (`11`, `12`):**
  1. Memilih proyek di **Workspace** otomatis menyuntikkan *Project Brief* & *Saved Prompts* ke sesi baru.
  2. Mengaktifkan toggle di **Workspace Skills** mengikat *System Instruction* & *MCP Tools* terkait (melalui `comboAgentMiddleware.ts` di OmniRoute).
* **Workflow Dual-Mode (`Obrolan` ↔ `NawakStudio`):**
  * Ketuk `Studio` di switcher bawah → input berubah menjadi workbench paralel (`Run 3 Agents Parallel` via Kotlin Coroutines ke `/a2a`), dipantau oleh **Live Updates (`ProgressStyle`)** Android 17.
* **Workflow Multi-Platform Handoff (`05`, `06`, `07`):**
  * Sesi di HP dapat dilanjutkan instan ke **iPad**, **Foldable 2-Pane**, atau **Laptop/PC** melalui **Handoff API (`Continue On`)** + **Firestore Real-time Sync**.

---

## 5. Checklist Teknis Implementasi Phase 02

1. **Gradle & Manifest:** Naikkan `compileSdk = 37` dan `targetSdk = 37`; dukung *Mandatory Adaptive Layouts* (`>600dp`) untuk HP, Foldable, Tablet/iPad, dan Desktop.
2. **Design System:** Terapkan token warna resmi launcher (`Pearl`, `Aurora Ink`, `Rose`, `Aurora Pink`, `Violet`, `Sky`) serta opsi `Kaca` (*Haze 2*) dan `Solid` di `NawakTheme.kt`.
3. **Android 17 APIs:** Implementasikan *App Bubbles*, *Live Updates*, *Handoff API*, *EyeDropper*, *Scoped Contact/Photo Picker*, dan izin *LAN Access*.
4. **OmniRoute Bridge:** Hubungkan Ktor/Retrofit client ke `agent-itsmefsw` (`/v1/chat/completions`, `/a2a`, dan status key rotator).
