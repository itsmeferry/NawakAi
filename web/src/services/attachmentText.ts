import type { AttachmentItem } from '../types/nawakai';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_EXTRACTED_CHARS_PER_FILE = 12_000;
export const MAX_EXTRACTED_CHARS_TOTAL = 24_000;

export type AttachmentExtractKind = 'text' | 'pdf' | 'docx' | 'xlsx' | 'image' | 'unsupported';

const TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'log', 'xml', 'yaml', 'yml',
  'toml', 'ini', 'env', 'html', 'htm', 'css', 'scss', 'js', 'jsx', 'ts', 'tsx', 'mjs',
  'cjs', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'kts', 'swift', 'c', 'h', 'cpp', 'hpp',
  'cs', 'php', 'sh', 'bash', 'zsh', 'sql', 'graphql', 'vue', 'svelte', 'dart', 'lua',
  'r', 'pl', 'scala', 'hs', 'ex', 'erl', 'clj', 'groovy', 'gradle', 'properties', 'srt', 'vtt',
]);

export function attachmentExtension(name: string): string {
  const parts = name.trim().toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function classifyAttachment(name: string, mimeType?: string): AttachmentExtractKind {
  const ext = attachmentExtension(name);
  const mime = (mimeType || '').toLowerCase();
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'bmp', 'svg'].includes(ext)) {
    return ext === 'svg' ? 'text' : 'image';
  }
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (ext === 'docx' || mime.includes('wordprocessingml')) return 'docx';
  if (ext === 'xlsx' || mime.includes('spreadsheetml')) return 'xlsx';
  if (TEXT_EXTS.has(ext) || mime.startsWith('text/') || mime === 'application/json') return 'text';
  return 'unsupported';
}

export function capExtractedText(text: string, cap = MAX_EXTRACTED_CHARS_PER_FILE): { text: string; truncated: boolean } {
  const clean = text.replace(/\u0000/g, '').trim();
  if (clean.length <= cap) return { text: clean, truncated: false };
  return { text: clean.slice(0, cap), truncated: true };
}

export interface AttachmentExtraction {
  extractedText?: string;
  extractionStatus: NonNullable<AttachmentItem['extractionStatus']>;
  extractionNote?: string;
}

function unavailable(note: string): AttachmentExtraction {
  return { extractionStatus: 'unavailable', extractionNote: note };
}

async function fileToBase64(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Baca isi lampiran: teks di klien; PDF/DOCX/XLSX lewat endpoint ekstraksi BFF. */
export async function extractAttachmentContent(file: File): Promise<AttachmentExtraction> {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return unavailable(`Berkas melebihi batas ${Math.round(MAX_ATTACHMENT_BYTES / 1024 / 1024)} MB, isinya tidak dibaca.`);
  }
  const kind = classifyAttachment(file.name, file.type);
  if (kind === 'image') return { extractionStatus: 'not_applicable' };
  if (kind === 'unsupported') {
    return unavailable('Format berkas ini belum bisa dibaca isinya oleh NawakAi.');
  }
  try {
    if (kind === 'text') {
      const raw = await file.text();
      if (!raw.trim()) return unavailable('Berkas teks kosong atau tidak terbaca.');
      const { text, truncated } = capExtractedText(raw);
      return {
        extractedText: text,
        extractionStatus: truncated ? 'partial' : 'ready',
        extractionNote: truncated ? 'Isi dipotong pada batas karakter.' : undefined,
      };
    }
    const { bffClient } = await import('./bffClient');
    const result = await bffClient.extractAttachmentText({
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      contentBase64: await fileToBase64(file),
    });
    if (!result.extractedText?.trim()) {
      return unavailable(result.note || 'Isi berkas tidak berhasil diekstrak.');
    }
    const { text, truncated } = capExtractedText(result.extractedText);
    return {
      extractedText: text,
      extractionStatus: result.status === 'partial' || truncated ? 'partial' : 'ready',
      extractionNote: result.note,
    };
  } catch {
    return unavailable('Ekstraksi isi berkas gagal; isinya tidak tersedia untuk dibaca.');
  }
}

/**
 * Blok konteks lampiran untuk prompt. Isi yang terbaca disertakan utuh
 * (dengan batas total); yang tidak terbaca dinyatakan eksplisit agar model
 * tidak mengarang isi dokumen.
 */
export function buildAttachmentPromptContext(attachments: AttachmentItem[]): string {
  if (attachments.length === 0) return '';
  let remaining = MAX_EXTRACTED_CHARS_TOTAL;
  const blocks: string[] = [];
  for (const att of attachments) {
    const header = `Lampiran: ${att.name} (${att.type}, ${att.sizeLabel})`;
    const content = att.extractedText?.trim();
    if (content && remaining > 0) {
      const slice = content.slice(0, remaining);
      remaining -= slice.length;
      const cut = slice.length < content.length || att.extractionStatus === 'partial';
      blocks.push(
        `--- MULAI ISI ${header}${cut ? ' (sebagian, dipotong pada batas karakter)' : ''} ---\n${slice}\n--- AKHIR ISI ${att.name} ---`
      );
    } else if (att.type === 'image') {
      blocks.push(
        `${header}. Ini gambar; isi visualnya tidak disertakan dalam teks permintaan ini. Jangan mengarang isi gambar.`
      );
    } else {
      blocks.push(
        `${header}. PENTING: isi berkas ini TIDAK tersedia dan TIDAK terbaca (${att.extractionNote || 'ekstraksi tidak tersedia'}). ` +
          'Kamu tidak mengetahui isi dokumen ini. Jangan mengarang, menebak, atau menyimpulkan isinya dari nama berkas. ' +
          'Sampaikan dengan jujur bahwa isinya belum bisa dibaca dan sarankan pengguna menempelkan teksnya atau memakai format TXT/MD/CSV/DOCX/XLSX/PDF teks.'
      );
    }
  }
  return `\n\n[Konteks lampiran pengguna]\n${blocks.join('\n\n')}`;
}

export function attachmentStatusLabel(att: AttachmentItem): string | null {
  switch (att.extractionStatus) {
    case 'ready':
      return 'Isi terbaca';
    case 'partial':
      return 'Terbaca sebagian';
    case 'pending':
      return 'Membaca isi…';
    case 'unavailable':
      return 'Isi tidak terbaca';
    default:
      return null;
  }
}
