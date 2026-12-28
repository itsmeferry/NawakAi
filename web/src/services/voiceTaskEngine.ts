import type { ComposerToolMode, RouteId } from '../types/nawakai';

/**
 * Deteksi perintah tugas NawakVoice.
 *
 * NawakVoice bukan hanya ngobrol: perintah kerja ("buatkan gambar…",
 * "jadikan PDF…", "riset…", "susun rencana tugas…") harus benar-benar
 * dieksekusi lewat pipeline yang sama dengan NawakNgobrol
 * (sendChatViaOmniRoute + toolMode), bukan dijawab teks oleh model.
 * Modul ini murni dan teruji; eksekusi ada di VoiceView.
 */

export type VoiceTaskKind =
  | 'image'
  | 'video'
  | 'pdf'
  | 'summarize'
  | 'task_plan'
  | 'research'
  | 'studio'
  | 'canvas'
  | 'learning'
  | 'open_menu'
  | 'needs_attachment'
  | 'destructive_confirm';

export interface VoiceTaskMatch {
  kind: VoiceTaskKind;
  /** Mode tool NawakNgobrol yang menjalankan tugas ini; null = aksi lokal. */
  toolMode: ComposerToolMode | null;
  title: string;
  /** Kalimat lisan saat tugas mulai dikerjakan. */
  spokenStart: string;
  targetRoute?: RouteId;
  actionLabel?: string;
}

const ACTION_VERB =
  /\b(buat(?:kan)?|bikin(?:kan)?|hasilkan|generate|create|make|gambar(?:kan)?|lukis(?:kan)?|desain(?:kan)?|visualkan|ilustrasikan|animasikan|videokan|edit|sunting|ubah|ganti|jadikan|konversi|ekspor|export|simpan|ringkas(?:kan)?|rangkum(?:kan)?|susun(?:kan)?|rencana(?:kan)?|riset|telusuri|cari(?:kan)?|bangun(?:kan)?|tulis(?:kan)?|draft|draf)\b/i;

/** Pertanyaan tentang cara, bukan perintah kerja: jangan eksekusi. */
const HOW_QUESTION =
  /^\s*(gimana|bagaimana|kenapa|mengapa|apa(?:kah)?|siapa|kapan|di ?mana|bisakah|bisa gak|bolehkah)\b/i;

const DESTRUCTIVE =
  /\b(hapus|delete|hilangkan|buang|kosongkan|reset)\b.*\b(file|data|riwayat|percakapan|gambar|dokumen|workspace|semua|semuanya)\b/i;

const OPEN_MENU: Array<{ pattern: RegExp; route: RouteId; label: string }> = [
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(menu )?(gambar|images?|image hub)\b/i, route: 'images', label: 'Images' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(menu )?(video|videos)\b/i, route: 'videos', label: 'Videos' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(studio)\b/i, route: 'studio', label: 'NawakStudio' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(ngobrol|chat)\b/i, route: 'ngobrol', label: 'NawakNgobrol' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(pustaka|library)\b/i, route: 'library', label: 'Pustaka' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(riwayat|history)\b/i, route: 'history', label: 'Riwayat' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(pengaturan|settings)\b/i, route: 'settings', label: 'Pengaturan' },
  { pattern: /\b(buka|tampilkan|pergi ke|open)\b.*\b(nawak\s*agent|tugas|tasks)\b/i, route: 'tasks', label: 'NawakAgent' },
];

export function detectVoiceTask(
  spokenText: string,
  opts?: { hasImageAttachment?: boolean; hasDocumentAttachment?: boolean }
): VoiceTaskMatch | null {
  const text = spokenText.trim();
  if (!text) return null;
  const lower = text.toLowerCase();
  const hasImage = opts?.hasImageAttachment === true;
  const hasDoc = opts?.hasDocumentAttachment === true;

  if (DESTRUCTIVE.test(lower)) {
    return {
      kind: 'destructive_confirm',
      toolMode: null,
      title: 'Konfirmasi Tindakan Destruktif',
      spokenStart:
        'Itu tindakan menghapus data, jadi tidak saya jalankan langsung dari suara. Buka menu terkait dan konfirmasi di layar ya, biar tidak ada yang terhapus tanpa sengaja.',
    };
  }

  for (const menu of OPEN_MENU) {
    if (menu.pattern.test(lower)) {
      return {
        kind: 'open_menu',
        toolMode: null,
        title: `Buka ${menu.label}`,
        spokenStart: `Siap, membuka ${menu.label}.`,
        targetRoute: menu.route,
        actionLabel: `Buka ${menu.label}`,
      };
    }
  }

  const explicitMention = /@(?:buatgambar|buatvideo|buatpdf|ringkasdokumen|rencanatugas|risetweb|studiobuilder|kanvas|belajar)\b/i.test(lower);
  if (!explicitMention && HOW_QUESTION.test(lower) && !/\btolong\b/i.test(lower)) return null;
  if (!explicitMention && !ACTION_VERB.test(lower)) return null;

  // Edit file/foto: butuh lampiran nyata, jangan pura-pura mengedit.
  if (/\b(edit|sunting|ubah|perbaiki|ganti)\b.*\b(file|dokumen|foto|gambar ini|gambarnya)\b/i.test(lower)) {
    if (hasImage) {
      return { kind: 'image', toolMode: 'image', title: 'Edit Gambar', spokenStart: 'Siap, gambarnya saya edit sekarang.' };
    }
    if (hasDoc) {
      return { kind: 'summarize', toolMode: 'summarize', title: 'Olah Dokumen', spokenStart: 'Siap, dokumennya saya olah sekarang.' };
    }
    return {
      kind: 'needs_attachment',
      toolMode: null,
      title: 'Butuh Lampiran',
      spokenStart:
        'Boleh, tapi file-nya belum terlampir di sesi suara ini. Ketuk ikon keyboard atau kamera untuk melampirkan file atau foto, lalu ulangi perintahnya ya.',
    };
  }

  if (
    /@buatvideo\b/i.test(lower) ||
    /\b(buat(?:kan)?|bikin(?:kan)?|generate|create|make)\b.*\b(video|klip|animasi)\b/i.test(lower) ||
    // Frasa lisan alami tanpa kata benda video: "animasikan kucing ini".
    /^\s*(tolong\s+)?(animasikan|videokan)\b/i.test(lower)
  ) {
    return { kind: 'video', toolMode: 'video', title: 'Buat Video', spokenStart: 'Siap, videonya saya siapkan sekarang.' };
  }
  if (
    /@buatgambar\b/i.test(lower) ||
    /\b(buat(?:kan)?|bikin(?:kan)?|gambar(?:kan)?|lukis(?:kan)?|desain(?:kan)?|generate|create|make)\b.*\b(gambar|ilustrasi|poster|logo|foto|visual|wallpaper|kartu|undangan|sampul)\b/i.test(lower) ||
    // Frasa lisan alami tanpa kata benda gambar: "gambarkan kucing
    // burgundi", "lukiskan pemandangan malam", "visualkan ide ini".
    /^\s*(tolong\s+)?(gambarkan|lukiskan|desainkan|visualkan|ilustrasikan)\b/i.test(lower)
  ) {
    return {
      kind: 'image',
      toolMode: 'image',
      title: hasImage ? 'Edit Gambar' : 'Buat Gambar',
      spokenStart: hasImage ? 'Siap, gambarnya saya edit sekarang.' : 'Siap, gambarnya saya buat sekarang.',
    };
  }
  if (
    /@buatpdf\b/i.test(lower) ||
    /\b(buat(?:kan)?|jadikan|konversi|ekspor|export|simpan|generate)\b.*\b(pdf|docx|dokumen|file)\b/i.test(lower) ||
    // Dokumen disebut namanya, bukan kata "dokumen": "tuliskan surat
    // izin", "buatkan laporan mingguan", "susun proposal kegiatan".
    /\b(buat(?:kan)?|tulis(?:kan)?|susun(?:kan)?|bikin(?:kan)?)\b.*\b(surat|laporan|proposal|makalah|esai|artikel|notulen|berita acara)\b/i.test(lower)
  ) {
    return { kind: 'pdf', toolMode: 'pdf', title: 'Buat Dokumen', spokenStart: 'Siap, dokumennya saya buat sekarang.' };
  }
  if (/@ringkasdokumen\b/i.test(lower) || /\b(ringkas(?:kan)?|rangkum(?:kan)?)\b/i.test(lower)) {
    return { kind: 'summarize', toolMode: 'summarize', title: 'Ringkas Dokumen', spokenStart: 'Siap, saya ringkaskan sekarang.' };
  }
  if (/@rencanatugas\b/i.test(lower) || /\b(rencana tugas|daftar tugas|to-?do list|susun(?:kan)? (?:rencana|jadwal|langkah)|buatkan rencana)\b/i.test(lower)) {
    return { kind: 'task_plan', toolMode: 'task_plan', title: 'Rencana Tugas', spokenStart: 'Siap, rencana tugasnya saya susun sekarang.' };
  }
  if (/@risetweb\b/i.test(lower) || /\b(riset|telusuri|cari(?:kan)? (?:info|informasi|berita|referensi|sumber)|berita terbaru)\b/i.test(lower)) {
    return { kind: 'research', toolMode: 'research', title: 'Riset Web', spokenStart: 'Siap, saya riset dari web sekarang.' };
  }
  if (/@studiobuilder\b/i.test(lower) || /\b(buat(?:kan)?|bangun(?:kan)?|bikin(?:kan)?)\b.*\b(aplikasi|website|web app|game|prototipe|landing page)\b/i.test(lower)) {
    return { kind: 'studio', toolMode: 'studio', title: 'Studio Builder', spokenStart: 'Siap, kerangka project-nya saya siapkan di Studio.' };
  }
  if (/@kanvas\b/i.test(lower) || /\b(kanvas|draf dokumen|draft dokumen)\b/i.test(lower)) {
    return { kind: 'canvas', toolMode: 'canvas', title: 'Kanvas', spokenStart: 'Siap, drafnya saya susun di Kanvas.' };
  }
  if (/@belajar\b/i.test(lower) || /\b(ajarkan|jelaskan bertahap|belajar)\b/i.test(lower)) {
    return { kind: 'learning', toolMode: 'learning', title: 'Belajar Terpandu', spokenStart: 'Siap, kita belajar bertahap ya.' };
  }
  return null;
}
