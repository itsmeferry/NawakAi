import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import ExcelJS from 'exceljs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';

export type ExportDocFormat = 'pdf' | 'docx' | 'csv' | 'xlsx';

export interface GeneratedDocArtifact {
  id: string;
  title: string;
  format: ExportDocFormat;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  summary: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanLine(text: string): string {
  return text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseTableRows(content: string): string[][] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const pipeRows = lines
    .filter((l) => l.includes('|'))
    .filter((l) => !/^\|?[\s:-]+\|[\s|:-]+\|?$/.test(l))
    .map((l) =>
      l
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim())
    );

  if (pipeRows.length >= 2) return pipeRows;

  const rows: string[][] = [['No', 'Bagian', 'Isi']];
  lines.forEach((line, idx) => {
    const clean = line.replace(/^[-*•]\s*/, '').replace(/^\d+\.\s*/, '');
    const colonIdx = clean.indexOf(':');
    if (colonIdx > 0 && colonIdx < 40) {
      rows.push([String(idx + 1), clean.slice(0, colonIdx).trim(), clean.slice(colonIdx + 1).trim()]);
    } else {
      rows.push([String(idx + 1), 'Poin', clean]);
    }
  });
  return rows;
}

async function buildPdfBuffer(title: string, content: string): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  page.drawText(cleanLine(title).slice(0, 72) || 'Dokumen NawakAi', {
    x: margin,
    y,
    size: 18,
    font: bold,
    color: rgb(0.06, 0.37, 0.51),
  });
  y -= 24;

  page.drawText(`Dibuat oleh NawakAi • ${new Date().toLocaleString('id-ID')}`, {
    x: margin,
    y,
    size: 9,
    font,
    color: rgb(0.4, 0.45, 0.5),
  });
  y -= 26;

  const rawLines = content.split(/\r?\n/);
  for (const rawLine of rawLines) {
    const trimmed = cleanLine(rawLine.replace(/\*\*/g, '').replace(/^#+\s*/, ''));
    if (!trimmed) {
      y -= 8;
      continue;
    }

    const words = trimmed.split(' ');
    let currentLine = '';
    const wrapped: string[] = [];
    for (const w of words) {
      const candidate = currentLine ? `${currentLine} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) wrapped.push(currentLine);
        currentLine = w;
      }
    }
    if (currentLine) wrapped.push(currentLine);

    for (const line of wrapped) {
      if (y < margin + 20) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      page.drawText(line, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.12, 0.14, 0.18),
      });
      y -= lineHeight;
    }
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

async function buildDocxBuffer(title: string, content: string): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: title || 'Dokumen NawakAi',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 180 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Dibuat oleh NawakAi • ${new Date().toLocaleString('id-ID')}`,
          italics: true,
          color: '64748B',
          size: 18,
        }),
      ],
      spacing: { after: 280 },
    }),
  ];

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      children.push(
        new Paragraph({
          text: line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, ''),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 100 },
        })
      );
      continue;
    }
    children.push(
      new Paragraph({
        children: [new TextRun({ text: line.replace(/\*\*/g, ''), size: 22 })],
        spacing: { after: 100 },
      })
    );
  }

  const doc = new Document({
    sections: [{ children }],
  });
  return await Packer.toBuffer(doc);
}

function buildCsvBuffer(rows: string[][]): Buffer {
  const escapeCell = (cell: string) => {
    const s = String(cell ?? '');
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
  return Buffer.from('\uFEFF' + csv, 'utf8');
}

async function buildXlsxBuffer(title: string, rows: string[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'NawakAi';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(title.slice(0, 28).replace(/[\\/?*[\]]/g, '') || 'NawakAi');
  rows.forEach((row, idx) => {
    const added = sheet.addRow(row);
    if (idx === 0) {
      added.font = { bold: true };
    }
  });
  sheet.columns.forEach((col: Partial<ExcelJS.Column>) => {
    col.width = 24;
  });
  const ab = await workbook.xlsx.writeBuffer();
  return Buffer.from(ab);
}

export async function generateDocumentArtifact(params: {
  userId: string;
  title: string;
  content: string;
  format: ExportDocFormat;
  conversationId?: string | null;
  baseOrigin?: string;
}): Promise<GeneratedDocArtifact> {
  const safeBase = params.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 48) || 'NawakAi-Dokumen';
  const fileName = `${safeBase}.${params.format}`;
  let buffer: Buffer;
  let mimeType: string;

  if (params.format === 'pdf') {
    buffer = await buildPdfBuffer(params.title, params.content);
    mimeType = 'application/pdf';
  } else if (params.format === 'docx') {
    buffer = await buildDocxBuffer(params.title, params.content);
    mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  } else if (params.format === 'xlsx') {
    buffer = await buildXlsxBuffer(params.title, parseTableRows(params.content));
    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else {
    buffer = buildCsvBuffer(parseTableRows(params.content));
    mimeType = 'text/csv';
  }

  const { attachment, downloadUrl } = await putObjectBuffer({
    userId: params.userId,
    originalName: fileName,
    mimeType,
    buffer,
    conversationId: params.conversationId ?? null,
    kind: params.format,
    metadata: { source: 'docGenerator', format: params.format },
    baseOrigin: params.baseOrigin,
  });

  await dataStore.incrementQuota(params.userId, { document_count: 1 });

  return {
    id: attachment.id,
    title: fileName,
    format: params.format,
    mimeType,
    sizeBytes: buffer.length,
    sizeLabel: formatSize(buffer.length),
    downloadUrl,
    summary: `Berkas ${params.format.toUpperCase()} nyata (${formatSize(buffer.length)}) siap diunduh.`,
  };
}
