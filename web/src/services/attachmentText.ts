import type { AttachmentItem } from '../types/nawakai';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_EXTRACTED_CHARS_PER_FILE = 12_000;
export const MAX_EXTRACTED_CHARS_TOTAL = 24_000;
export const MAX_VISION_IMAGES = 4;
export const MAX_VISION_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 10;
export const MAX_ATTACHMENT_TOTAL_BYTES = 25 * 1024 * 1024;

export interface AttachmentBatchCandidate { name: string; size: number }
export interface AttachmentBatchResult<T extends AttachmentBatchCandidate> {
  accepted: T[]; rejected: { name: string; reason: string }[];
}
/** Pagar multi-file nyata: jumlah, total ukuran, duplikat nama+ukuran. */
export function guardAttachmentBatch<T extends AttachmentBatchCandidate>(
  existing: AttachmentBatchCandidate[], incoming: T[]
): AttachmentBatchResult<T> {
  const accepted: T[] = []; const rejected: {name:string;reason:string}[] = [];
  const seen = new Set(existing.map(a=>`${a.name.toLowerCase()}::${a.size}`));
  let total = existing.reduce((n,a)=>n+a.size,0);
  for (const f of incoming) {
    const key=`${f.name.toLowerCase()}::${f.size}`;
    if (existing.length+accepted.length>=MAX_ATTACHMENTS_PER_MESSAGE) { rejected.push({name:f.name,reason:`melebihi batas ${MAX_ATTACHMENTS_PER_MESSAGE} berkas per pesan`}); continue; }
    if (seen.has(key)) { rejected.push({name:f.name,reason:'berkas yang sama sudah dilampirkan'}); continue; }
    if (total+f.size>MAX_ATTACHMENT_TOTAL_BYTES) { rejected.push({name:f.name,reason:'total lampiran melebihi 25 MB'}); continue; }
    seen.add(key); total+=f.size; accepted.push(f);
  }
  return {accepted,rejected};
}
export function hasPendingExtraction(attachments: AttachmentItem[]): boolean {
  return attachments.some(a=>a.extractionStatus==='pending');
}
const VISION_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export interface VisionImagePayload {
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface SkippedVisionImage {
  name: string;
  reason: string;
}

/** Perkiraan byte terdekode dari data URL base64. */
export function dataUrlApproxBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 1).replace(/\s/g, '');
  return Math.floor((b64.length * 3) / 4);
}

export function dataUrlMimeType(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;,]+);base64,/i);
  const mime = (match?.[1] || '').toLowerCase();
  return mime === 'image/jpg' ? 'image/jpeg' : mime;
}

/**
 * Pilih gambar lampiran yang layak dikirim ke penyedia vision
 * (maks 4, maks ~4MB/gambar, format png/jpeg/webp/gif). Sisanya
 * dilaporkan jujur agar prompt tidak mengklaim gambar terlihat.
 * `dataUrlOverrides` dipakai hasil downscale per id lampiran.
 */
export function collectVisionImages(
  attachments: AttachmentItem[],
  dataUrlOverrides?: Map<string, string>
): { images: VisionImagePayload[]; skipped: SkippedVisionImage[] } {
  const images: VisionImagePayload[] = [];
  const skipped: SkippedVisionImage[] = [];
  for (const att of attachments) {
    if (att.type !== 'image') continue;
    const dataUrl = dataUrlOverrides?.get(att.id) || att.previewDataUrl || '';
    if (!dataUrl.startsWith('data:')) {
      skipped.push({ name: att.name, reason: 'data gambar tidak tersedia' });
      continue;
    }
    if (images.length >= MAX_VISION_IMAGES) {
      skipped.push({ name: att.name, reason: `melebihi batas ${MAX_VISION_IMAGES} gambar per pesan` });
      continue;
    }
    const mimeType = dataUrlMimeType(dataUrl);
    if (!VISION_MIME_TYPES.has(mimeType)) {
      skipped.push({ name: att.name, reason: `format ${mimeType || 'tidak dikenal'} belum didukung untuk dibaca AI` });
      continue;
    }
    if (dataUrlApproxBytes(dataUrl) > MAX_VISION_IMAGE_BYTES) {
      skipped.push({ name: att.name, reason: 'ukuran gambar melebihi 4 MB' });
      continue;
    }
    images.push({ name: att.name, mimeType, dataUrl });
  }
  return { images, skipped };
}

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
export function buildAttachmentPromptContext(
  attachments: AttachmentItem[],
  options?: { visionIncludedNames?: ReadonlySet<string>; visionSkipped?: SkippedVisionImage[] }
): string {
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
      if (options?.visionIncludedNames?.has(att.name)) {
        blocks.push(
          `${header}. Gambar ini DISERTAKAN dan dapat kamu lihat; jawab berdasarkan isi visualnya yang benar-benar terlihat, jangan mengarang detail yang tidak jelas.`
        );
      } else {
        const skipped = options?.visionSkipped?.find((sk) => sk.name === att.name);
        blocks.push(
          `${header}. Ini gambar; isi visualnya TIDAK disertakan dalam permintaan ini${skipped ? ` (${skipped.reason})` : ''}. Kamu tidak melihat gambar ini. Jangan mengarang isinya; sampaikan jujur bila pengguna menanyakan isinya.`
        );
      }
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
