# Skill Registry NawakAi

Dokumen ini menjelaskan sumber tunggal skill bawaan NawakAi dan cara
menjaganya tetap sinkron dengan penalaran server serta template prompt.

## Sumber tunggal

`web/src/data/skillRegistry.ts` adalah sumber tunggal
untuk skill bawaan. File itu memuat:

- `SKILLS_CATALOG` — katalog skill yang tampil di aplikasi, termasuk
  `NAWAK_CLONE_SUBSKILLS` untuk 11 aspek panduan Nawak Clone (aspek
  panduan satu eksekusi, bukan 11 tahap eksekusi terpisah).
- `SKILL_REGISTRY_METADATA` — metadata per skill: intent penalaran
  server, mode eksekusi bawaan, dan slug template prompt bila ada.
- `SKILL_REGISTRY` — gabungan katalog dan metadata, siap dibaca kode baru.
- `getSkillById()` / `getSkillRegistryEntry()` — pencarian satu skill
  berdasarkan `id`.
- `SKILL_REASONING_INTENTS` dan `SKILL_EXECUTION_MODES` — daftar nilai
  yang sah untuk intent dan mode.

`web/src/data/appData.ts` hanya meneruskan
(`re-export`) `SKILLS_CATALOG` dan `NAWAK_CLONE_SUBSKILLS` dari registry
demi kompatibilitas pemanggil lama. Kode baru sebaiknya mengimpor
langsung dari `skillRegistry.ts`, seperti `AppContext.tsx` dan test
routing saat ini.

Skill buatan pengguna (custom skill) tidak masuk registry ini; skill
tersebut tetap digabung dengan katalog bawaan saat aplikasi berjalan.

## Istilah yang dipakai

- Permukaan aplikasi: **NawakNgobrol** (`ngobrol`), **NawakStudio**
  (`studio`), dan **NawakVoice** (`voice`).
- Mode eksekusi: `fast_agent` (Mode Cepat) untuk tugas ringan satu
  langkah, `thinking_agent` (Mode Berpikir) untuk analisis, perbandingan,
  keputusan, dan hitungan, `agentic_full` (Mode Agentik) untuk tugas
  multi-langkah, dan `nawak_clone_11_stage` khusus pipeline Nawak Clone.
  Mode bawaan skill adalah nilai awal; router tetap boleh menaikkan mode
  bila tugas membutuhkannya. Lihat `docs/architecture/thinking-agent.md`.
- Intent penalaran mengikuti `ReasoningIntent` di
  `server/reasoningEngine.ts`: `chat`, `research`, `image`, `video`,
  `pdf`, `summarize`, `studio`, `task_plan`, `canvas`, dan `learning`.

## Peta skill

| Skill (`id`) | Intent | Mode bawaan | Permukaan | Slug template |
| --- | --- | --- | --- | --- |
| `skill-nawak-clone` | `studio` | `nawak_clone_11_stage` | NawakStudio | `nawak-clone-11-aspek` |
| `skill-copywriter` | `canvas` | `fast_agent` | NawakNgobrol | `nawak-tulis-caption` |
| `skill-bahasa-daerah-walikan` | `chat` | `fast_agent` | NawakNgobrol | `nawak-bahasa-daerah-walikan` |
| `skill-doc-writer` | `canvas` | `fast_agent` | NawakNgobrol | `nawak-draf-dokumen` |
| `skill-pdf-summary` | `pdf` | `fast_agent` | NawakNgobrol | `nawak-rangkum-cepat` |
| `skill-research` | `research` | `agentic_full` | NawakNgobrol | `nawak-cek-fakta` |
| `skill-image-concept` | `image` | `fast_agent` | NawakNgobrol | `nawak-konsep-poster` |
| `skill-task-planner` | `task_plan` | `fast_agent` | NawakNgobrol | `nawak-susun-todo` |
| `skill-android-scaffold` | `studio` | `agentic_full` | NawakStudio | `nawak-android-compose` |
| `skill-web-builder` | `studio` | `agentic_full` | NawakStudio | `nawak-buat-webapp` |
| `skill-code-debug` | `studio` | `agentic_full` | NawakStudio | `nawak-audit-kode` |
| `skill-data-matrix` | `canvas` | `fast_agent` | NawakNgobrol | `nawak-tabel-kpi` |
| `skill-voice-command` | `chat` | `fast_agent` | NawakVoice | `nawak-perintah-suara` |
| `skill-read-aloud` | `summarize` | `fast_agent` | NawakVoice | `nawak-ringkasan-audio` |
| `skill-buat-prompt` | `canvas` | `fast_agent` | NawakNgobrol | `nawak-buat-prompt` |
| `skill-karier-wawancara` | `learning` | `fast_agent` | NawakVoice | `nawak-karier-wawancara` |

Sejak template 7 skill dilengkapi, skill ke-15 Buat Prompt ditambah
(tahap 2 prompts.chat, juga `@BuatPrompt` di popover composer), dan
skill ke-16 Karier & Wawancara ditambah (tahap 3 prompts.chat, juga
`@Wawancara`; mode interview-nya hidup di NawakVoice), ke-16
skill katalog punya slug template
kurasi di `server/promptEngine.ts` (skill-doc-writer memakai
`nawak-draf-dokumen` yang sudah ada).

## Aturan sinkronisasi

Tiga tempat berikut harus berubah dalam satu perubahan yang sama bila
salah satunya berubah:

1. `web/src/data/skillRegistry.ts` — katalog,
   metadata intent/mode, dan slug template.
2. `server/reasoningEngine.ts` — daftar `ReasoningIntent` di server.
3. `server/promptEngine.ts` — template kurasi dan slug-nya.

Menambah skill bawaan berarti: tambahkan entri katalog dan metadata di
registry, pastikan intent-nya ada di server, dan isi `templateSlug`
hanya bila template-nya benar-benar ada. Test registry di
`web/src/__tests__/reasoningAndRouting.test.ts`
memeriksa keunikan `id`, kelengkapan metadata, kesahihan intent dan
mode, serta keberadaan skill Bahasa Daerah & Walikan.

## Pemakaian saat runtime

Skill bawaan yang dipilih lewat "Gunakan Skill" menjadi `activeSkillId`
di aplikasi dan memengaruhi dispatch pesan berikutnya melalui
`resolveActiveSkillDispatch()` + `resolveNgobrolRoute()`
(`web/src/services/ngobrolRoute.ts`, satu pintu
keputusan tier/workflow, mode, dan skill untuk NawakNgobrol):

- `reasoningIntent` diteruskan ke planner server sebagai `activeSkill`
  dan, bila memetakan ke tool khusus (riset/gambar/video/pdf/ringkas/
  Studio/rencana tugas), menjadi tool mode efektif.
- `templateSlug` skill menang atas saran template planner untuk chat.
- `defaultExecutionMode` `agentic_full`/`nawak_clone_11_stage` menaikkan
  mode rute; Mode Berpikir dari isyarat prompt tetap berlaku untuk skill
  chat/canvas.
- Pilihan eksplisit pengguna (tool mode/@mention) selalu menang atas
  metadata skill. Skill buatan pengguna tidak ada di registry dan tetap
  memakai jalur lama.

Label tahap yang ditampilkan ke pengguna (`AGENT_STAGE_LABELS` di
`types/nawakai.ts`) jujur soal pekerjaan nyata: Analisis maksud,
Koordinasi, Penyusunan rencana, Eksekusi jawaban/kode (satu eksekutor
LLM), Pencarian web (tool), Konteks & memori, Pemeriksaan hasil, dan
Antarmuka suara. Id peran internal dipertahankan untuk kompatibilitas
payload/trace.

Belum ada skill yang memakai `thinking_agent` sebagai mode bawaan; mode
itu dipilih router untuk tugas analisis.
