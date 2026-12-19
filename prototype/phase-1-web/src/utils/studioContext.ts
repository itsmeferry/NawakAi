import type { StudioProject } from '../types/nawakai';

export type StudioEditIntent = 'CREATE_NEW' | 'MODIFY_EXISTING';

export interface StudioHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ActiveProjectContext {
  projectTitle: string;
  activeFilePath: string;
  existingCode: string;
  fileList: string[];
}

export interface StudioFileUndoSnapshot {
  id: string;
  label: string;
  files: Array<{
    path: string;
    lang: string;
    content: string;
    existed: boolean;
  }>;
}

const MAX_HISTORY_TURNS = 14;
const MAX_HISTORY_TURN_CHARS = 2400;
const MAX_EXISTING_CODE_CHARS = 26000;

const EXPLICIT_START_OVER_RE =
  /\b(buat\s+baru\s+dari\s+awal|bikin\s+baru\s+dari\s+awal|mulai\s+(?:baru|ulang)\s+dari\s+(?:awal|nol)|ganti\s+total\s+(?:konsep|desain|website|tema|aplikasi)|reset\s+(?:total|proyek|website|aplikasi)|buang\s+semua|start\s+(?:over|fresh)|create\s+from\s+scratch|rebuild\s+from\s+scratch|brand\s+new\s+website)\b/i;

const MODIFY_EXISTING_CUE_RE =
  /\b(tambahkan|tambah|tambahin|ubah|ubahin|ganti|gantiin|edit|sunting|perbaiki|benahi|rapihkan|rapikan|hapus|hilangkan|kurangi|geser|pindahkan|perbesar|perkecil|sesuaikan|perbarui|update|revisi|modifikasi|poles|selaraskan|lanjutkan|lanjut|warna|font|tipografi|menu|navigasi|navbar|header|footer|hero|tombol|button|kartu|card|section|bagian|contact\s*us|kontak|form|formulir|harga|produk|item|tersebut|ini|sebelumnya|yang\s+tadi|di\s+atas|di\s+bawah|add|change|modify|fix|remove|delete|rename|restyle|keep|same)\b/i;

/**
 * Strips giant raw fenced code blocks from older assistant turns so token budget
 * prioritizes the locked activeProjectContext.existingCode while preserving full narrative context.
 */
function compactHistoryMessage(content: string): string {
  const withoutHugeCode = content.replace(/```([\w+-]*)\n([\s\S]*?)```/g, (match, lang, body) => {
    if (typeof body === 'string' && body.length > 700) {
      return `[Blok kode ${lang || 'text'} ${body.length} karakter — versi terbaru dikirim pada activeProjectContext.existingCode]`;
    }
    return match;
  });
  const trimmed = withoutHugeCode.trim();
  if (trimmed.length <= MAX_HISTORY_TURN_CHARS) return trimmed;
  return `${trimmed.slice(0, MAX_HISTORY_TURN_CHARS)}\n…[diringkas aman]`;
}

export function buildStudioHistoryTurns(
  messages: Array<{ role: 'user' | 'assistant'; text: string; isError?: boolean }>,
  currentPrompt?: string,
  maxTurns = MAX_HISTORY_TURNS
): StudioHistoryTurn[] {
  const cap = Math.max(1, Math.min(20, maxTurns));
  const filtered = messages.filter((m) => !m.isError && m.text.trim().length > 0);
  // Avoid duplicating the current prompt if it was just appended as the last user message
  const trimmedCurrent = (currentPrompt || '').trim();
  const withoutTrailingCurrent =
    trimmedCurrent &&
    filtered.length > 0 &&
    filtered[filtered.length - 1].role === 'user' &&
    filtered[filtered.length - 1].text.trim() === trimmedCurrent
      ? filtered.slice(0, -1)
      : filtered;

  return withoutTrailingCurrent.slice(-cap).map((m) => ({
    role: m.role,
    content: m.role === 'assistant' ? compactHistoryMessage(m.text) : m.text.trim().slice(0, MAX_HISTORY_TURN_CHARS),
  }));
}

export function buildActiveProjectContext(
  project: Pick<StudioProject, 'name' | 'files'>,
  preferredFilePath?: string | null
): ActiveProjectContext | null {
  const files = project.files ?? [];
  if (files.length === 0) return null;

  // Prefer active selected file if it has real code, otherwise prefer primary HTML file shown in Preview
  const byPreferred = preferredFilePath
    ? files.find((f) => f.path === preferredFilePath && f.content.trim().length > 0)
    : undefined;
  const primaryHtml = files.find(
    (f) => f.path.toLowerCase().endsWith('.html') && f.content.trim().length > 0
  );
  const primaryReact = files.find(
    (f) => /\.(tsx|jsx)$/i.test(f.path) && f.content.trim().length > 0
  );
  const firstNonEmpty = files.find((f) => f.content.trim().length > 0);
  const activeFile = byPreferred ?? primaryHtml ?? primaryReact ?? firstNonEmpty;
  if (!activeFile) return null;

  return {
    projectTitle: (project.name || 'Proyek Studio').slice(0, 120),
    activeFilePath: activeFile.path.slice(0, 160),
    existingCode: activeFile.content.slice(0, MAX_EXISTING_CODE_CHARS),
    fileList: files.map((f) => f.path).slice(0, 40),
  };
}

export function classifyStudioEditIntent(
  prompt: string,
  activeProjectContext?: ActiveProjectContext | null
): StudioEditIntent {
  const cleaned = (prompt || '').trim();
  if (EXPLICIT_START_OVER_RE.test(cleaned)) {
    return 'CREATE_NEW';
  }
  const hasExistingCode = Boolean(activeProjectContext?.existingCode?.trim());
  if (!hasExistingCode) {
    return 'CREATE_NEW';
  }
  if (MODIFY_EXISTING_CUE_RE.test(cleaned) || hasExistingCode) {
    return 'MODIFY_EXISTING';
  }
  return 'CREATE_NEW';
}

export function buildIncrementalStudioPrompt(
  promptText: string,
  activeProjectContext: ActiveProjectContext | null,
  editIntent: StudioEditIntent
): string {
  if (editIntent === 'MODIFY_EXISTING' && activeProjectContext?.existingCode.trim()) {
    const ext = activeProjectContext.activeFilePath.split('.').pop()?.toLowerCase() || 'html';
    const fenceLang =
      ext === 'kt' ? 'kotlin' : ext === 'css' ? 'css' : ext === 'js' ? 'javascript' : 'html';
    const fileListText =
      activeProjectContext.fileList.length > 0
        ? activeProjectContext.fileList.join(', ')
        : activeProjectContext.activeFilePath;

    return [
      `PERMINTAAN REVISI PENGGUNA:\n${promptText}`,
      `[MODE: MODIFY_EXISTING — EDIT INKREMENTAL TERKUNCI]
Proyek Aktif: ${activeProjectContext.projectTitle}
Berkas Aktif: ${activeProjectContext.activeFilePath}
Daftar Berkas Proyek: ${fileListText}

ATURAN WAJIB:
1. Jadikan kode \`existingCode\` di bawah sebagai sumber kerja yang DIKUNCI.
2. WAJIB pertahankan 100% nama brand, palet warna, tema gelap/terang, tipografi, struktur layout, navbar, item menu/produk, harga, dan fitur lama.
3. HANYA tambahkan atau ubah bagian yang diminta user dengan gaya visual dan palet warna yang PERSIS SAMA.
4. DILARANG keras mengganti seluruh website dengan template generik (seperti NawakStudio, landing page agency putih/ungu, dsb.) kecuali user eksplisit meminta buat baru dari awal.
5. Kembalikan KODE LENGKAP yang sudah diperbarui dalam satu blok \`\`\`${fenceLang} agar live Preview Studio langsung ter-update mulus tanpa fitur lama hilang.

KODE LAMA TERKUNCI (\`${activeProjectContext.activeFilePath}\`):
\`\`\`${fenceLang}
${activeProjectContext.existingCode}
\`\`\``,
    ].join('\n\n');
  }

  return `${promptText}\n\nBalas ringkas dalam bahasa Indonesia dan sertakan kode lengkap siap pakai dalam code block. Untuk Web/PWA/Game 2D sertakan satu blok \`\`\`html utuh dan interaktif. Untuk Android sertakan blok \`\`\`kotlin Jetpack Compose Material 3.`;
}
