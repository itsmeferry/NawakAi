import { inflateRawSync, inflateSync } from 'node:zlib';

// Ekstraksi teks lampiran tanpa dependensi tambahan (Render hanya memasang
// dependensi web + zod/docx/exceljs/pdf-lib/express/dotenv; tidak ada parser
// PDF/DOCX). DOCX/XLSX adalah zip XML: dibaca dengan pembaca zip minimal di
// bawah. PDF: teks dari content stream FlateDecode (Tj/TJ) — bekerja untuk
// PDF teks sederhana; PDF hasil pindai/terenkripsi/font khusus akan jujur
// berstatus unavailable/partial, bukan dikarang.

export const MAX_EXTRACT_BYTES = 10 * 1024 * 1024;
const MAX_TEXT_CHARS = 60_000;

export interface ExtractResult {
  status: 'ready' | 'partial' | 'unavailable';
  extractedText: string;
  note?: string;
}

function cap(text: string): { text: string; truncated: boolean } {
  const clean = text.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').trim();
  return clean.length <= MAX_TEXT_CHARS
    ? { text: clean, truncated: false }
    : { text: clean.slice(0, MAX_TEXT_CHARS), truncated: true };
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&');
}

/** Pembaca zip minimal: central directory + metode store/deflate. */
export function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Cari End Of Central Directory dari belakang.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65_557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return entries;
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  for (let n = 0; n < count && offset + 46 <= buffer.length; n += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
    offset += 46 + nameLen + extraLen + commentLen;
    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    try {
      if (method === 0) entries.set(name, Buffer.from(compressed));
      else if (method === 8) entries.set(name, inflateRawSync(compressed));
    } catch {
      // entri rusak dilewati
    }
  }
  return entries;
}

export function extractDocxText(buffer: Buffer): ExtractResult {
  const entries = readZipEntries(buffer);
  const doc = entries.get('word/document.xml');
  if (!doc) return { status: 'unavailable', extractedText: '', note: 'Struktur DOCX tidak dikenali.' };
  const xml = doc.toString('utf8');
  const paragraphs = xml
    .split(/<\/w:p>/)
    .map((p) => {
      const texts = [...p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((m) => decodeXmlEntities(m[1]));
      return texts.join('');
    })
    .filter((p) => p.trim());
  const { text, truncated } = cap(paragraphs.join('\n'));
  if (!text) return { status: 'unavailable', extractedText: '', note: 'DOCX tidak berisi teks yang terbaca.' };
  return { status: truncated ? 'partial' : 'ready', extractedText: text };
}

export function extractXlsxText(buffer: Buffer): ExtractResult {
  const entries = readZipEntries(buffer);
  const shared: string[] = [];
  const sharedXml = entries.get('xl/sharedStrings.xml')?.toString('utf8');
  if (sharedXml) {
    for (const si of sharedXml.split(/<\/si>/)) {
      const texts = [...si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decodeXmlEntities(m[1]));
      if (texts.length) shared.push(texts.join(''));
    }
  }
  const sheetNames = [...entries.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort();
  if (sheetNames.length === 0) {
    return { status: 'unavailable', extractedText: '', note: 'Struktur XLSX tidak dikenali.' };
  }
  const lines: string[] = [];
  for (const sheetName of sheetNames) {
    const xml = entries.get(sheetName)!.toString('utf8');
    for (const rowMatch of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells: string[] = [];
      for (const cellMatch of rowMatch[1].matchAll(/<c(?:\s([^>]*))?>([\s\S]*?)<\/c>/g)) {
        const attrs = cellMatch[1] ?? '';
        const inner = cellMatch[2];
        const type = /t="([^"]+)"/.exec(attrs)?.[1];
        const value = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
        const inline = [...inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
          .map((m) => decodeXmlEntities(m[1]))
          .join('');
        if (type === 's' && value !== undefined) cells.push(shared[parseInt(value, 10)] ?? '');
        else if (inline) cells.push(inline);
        else if (value !== undefined) cells.push(decodeXmlEntities(value));
        else cells.push('');
      }
      if (cells.some((c) => c.trim())) lines.push(cells.join('\t'));
    }
  }
  const { text, truncated } = cap(lines.join('\n'));
  if (!text) return { status: 'unavailable', extractedText: '', note: 'XLSX tidak berisi sel yang terbaca.' };
  return { status: truncated ? 'partial' : 'ready', extractedText: text };
}

function unescapePdfString(s: string): string {
  return s.replace(/\\(\\|\(|\)|n|r|t|b|f|[0-7]{1,3})/g, (_, esc: string) => {
    switch (esc) {
      case 'n': return '\n';
      case 'r': return '\r';
      case 't': return '\t';
      case 'b': return '\b';
      case 'f': return '\f';
      case '\\': case '(': case ')': return esc;
      default: return String.fromCharCode(parseInt(esc, 8));
    }
  });
}

export function extractPdfText(buffer: Buffer): ExtractResult {
  const latin = buffer.toString('latin1');
  if (!latin.startsWith('%PDF')) {
    return { status: 'unavailable', extractedText: '', note: 'Berkas bukan PDF yang valid.' };
  }
  if (/\/Encrypt\b/.test(latin)) {
    return { status: 'unavailable', extractedText: '', note: 'PDF terenkripsi/berkata sandi, isinya tidak bisa dibaca.' };
  }
  const chunks: string[] = [];
  let streamCount = 0;
  let decodedCount = 0;
  for (const match of latin.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    streamCount += 1;
    const raw = Buffer.from(match[1], 'latin1');
    let content: string | null = null;
    try {
      content = inflateSync(raw).toString('latin1');
      decodedCount += 1;
    } catch {
      // Mungkin stream tidak terkompresi.
      if (/\b(Tj|TJ|BT)\b/.test(match[1])) content = match[1];
    }
    if (!content) continue;
    for (const textMatch of content.matchAll(/\((?:\\.|[^\\()])*\)\s*(?:Tj|'|")|\[(?:[^\]])*\]\s*TJ/g)) {
      const segment = textMatch[0];
      const parts = [...segment.matchAll(/\((?:\\.|[^\\()])*\)/g)].map((m) =>
        unescapePdfString(m[0].slice(1, -1))
      );
      if (parts.length) chunks.push(parts.join(''));
    }
    if (/\bT\*/.test(content)) chunks.push('\n');
  }
  const { text, truncated } = cap(chunks.join(' ').replace(/[ \t]{2,}/g, ' '));
  if (text.length < 20) {
    return {
      status: 'unavailable',
      extractedText: '',
      note: 'Teks PDF tidak berhasil diekstrak (mungkin hasil pindai/gambar atau font khusus).',
    };
  }
  const partial = truncated || decodedCount < streamCount;
  return {
    status: partial ? 'partial' : 'ready',
    extractedText: text,
    note: partial ? 'Ekstraksi PDF bersifat sebagian; urutan/format bisa tidak sempurna.' : undefined,
  };
}

export function extractAttachmentBuffer(fileName: string, buffer: Buffer): ExtractResult {
  if (buffer.length > MAX_EXTRACT_BYTES) {
    return { status: 'unavailable', extractedText: '', note: 'Berkas melebihi batas 10 MB.' };
  }
  const ext = fileName.trim().toLowerCase().split('.').pop() ?? '';
  try {
    if (ext === 'docx') return extractDocxText(buffer);
    if (ext === 'xlsx') return extractXlsxText(buffer);
    if (ext === 'pdf') return extractPdfText(buffer);
  } catch {
    return { status: 'unavailable', extractedText: '', note: 'Ekstraksi isi berkas gagal.' };
  }
  return { status: 'unavailable', extractedText: '', note: 'Format berkas ini belum bisa dibaca isinya.' };
}
