/**
 * Resolver ekspresi mata timeline 18px — murni tanpa CSS/komponen agar
 * bisa diuji langsung. Dipakai TimelineEyesLoader (SVG) dan
 * UnifiedThoughtTimeline (memilih ekspresi dari event aktif).
 */
export type TimelineEyeExpression =
  | 'intent'
  | 'thought'
  | 'search'
  | 'file'
  | 'code'
  | 'creative'
  | 'voice'
  | 'validate'
  | 'repair'
  | 'greeting'
  | 'done'
  | 'error';

export type TimelineEyeMode = 'ngobrol' | 'studio' | 'voice';

/**
 * Resolver otomatis ekspresi mata dari teks langkah/status timeline.
 * Status error/warning/done selalu menang atas teks.
 */
export function resolveTimelineEyeExpr(
  text = '',
  status: 'running' | 'done' | 'error' | 'warning' = 'running',
  mode?: TimelineEyeMode,
): TimelineEyeExpression {
  if (status === 'error') return 'error';
  if (status === 'warning') return 'repair';
  if (status === 'done') return 'done';

  const t = text.toLowerCase();
  if (/^(hai|hi|halo|hello|selamat)\b/.test(t)) return 'greeting';
  if (mode === 'voice' || /suara|voice|dengar|transkrip|wawancara/.test(t)) return 'voice';
  // Baris "Files (n)" Studio adalah hasil kreatif, bukan membaca berkas.
  if (/files\s*\(/.test(t)) return 'creative';
  if (/cari|search|riset|\bweb\b|sumber|cek terbaru/.test(t)) return 'search';
  if (/file|berkas|dokumen|pdf|lampiran|membaca konteks|reading/.test(t)) return 'file';
  if (/kode|code|build|kompilasi|membangun|apk|aab|react|tailwind|\btsx?\b/.test(t)) return 'code';
  if (/gambar|desain|\bui\b|visual|ilustrasi|logo|kreatif|pratinjau/.test(t)) return 'creative';
  if (/perbaik|repair|ulang|retry|fix/.test(t)) return 'repair';
  if (/validasi|periksa|kerapian|audit|\bqa\b|uji|test|merapikan|cek/.test(t)) return 'validate';
  if (/paham|analisis|menganalisis|intent|tujuan|rencana|struktur/.test(t)) return 'intent';
  return 'thought';
}

