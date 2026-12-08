export interface PdfSectionInput {
  heading: string;
  paragraphs: string[];
}

export interface PdfDocumentInput {
  title: string;
  subtitle?: string;
  sections: PdfSectionInput[];
}

function toAsciiSafe(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(raw: string): string {
  return toAsciiSafe(raw).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars = 78): string[] {
  const clean = toAsciiSafe(text).trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface DrawLine {
  text: string;
  fontSize: number;
  bold: boolean;
  spacingAfter: number;
}

/**
 * Pure TypeScript PDF 1.4 binary builder with Helvetica / Helvetica-Bold fonts,
 * multi-page pagination, and clean typography.
 */
export function buildValidPdfBuffer(doc: PdfDocumentInput): { buffer: Buffer; pageCount: number } {
  const queue: DrawLine[] = [];

  queue.push({ text: doc.title || 'Dokumen NawakAi', fontSize: 18, bold: true, spacingAfter: 8 });
  if (doc.subtitle) {
    for (const line of wrapText(doc.subtitle, 74)) {
      queue.push({ text: line, fontSize: 11, bold: false, spacingAfter: 6 });
    }
    queue.push({ text: '', fontSize: 8, bold: false, spacingAfter: 8 });
  }

  for (const sec of doc.sections) {
    if (sec.heading) {
      queue.push({ text: sec.heading, fontSize: 13, bold: true, spacingAfter: 6 });
    }
    for (const p of sec.paragraphs) {
      const wrapped = wrapText(p, 78);
      for (const w of wrapped) {
        queue.push({ text: w, fontSize: 10.5, bold: false, spacingAfter: 4 });
      }
      queue.push({ text: '', fontSize: 6, bold: false, spacingAfter: 4 });
    }
  }

  if (queue.length === 0) {
    queue.push({ text: 'Dokumen kosong dari NawakAi', fontSize: 12, bold: false, spacingAfter: 6 });
  }

  const pageTop = 760;
  const pageBottom = 56;
  const leftMargin = 54;
  const pages: string[] = [];

  let ops: string[] = [];
  let y = pageTop;

  const flushPage = () => {
    if (ops.length > 0) {
      pages.push(ops.join('\n'));
      ops = [];
      y = pageTop;
    }
  };

  for (const item of queue) {
    const lineHeight = item.fontSize + item.spacingAfter;
    if (y - lineHeight < pageBottom) {
      flushPage();
    }
    if (item.text.trim()) {
      const fontKey = item.bold ? '/F2' : '/F1';
      ops.push('BT');
      ops.push(`${fontKey} ${item.fontSize} Tf`);
      ops.push(`1 0 0 1 ${leftMargin} ${y} Tm`);
      ops.push(`(${escapePdfString(item.text)}) Tj`);
      ops.push('ET');
    }
    y -= lineHeight;
  }
  flushPage();

  if (pages.length === 0) {
    pages.push('BT\n/F1 12 Tf\n1 0 0 1 54 760 Tm\n(NawakAi Document) Tj\nET');
  }

  // Build PDF objects:
  // 1: Catalog
  // 2: Pages
  // 3: Font F1 (Helvetica)
  // 4: Font F2 (Helvetica-Bold)
  // 5..(5+N-1): Page objects
  // (5+N)..(5+2N-1): Content streams
  const objects: string[] = [];
  const pageCount = pages.length;
  const pageObjNums: number[] = [];
  for (let i = 0; i < pageCount; i++) {
    pageObjNums.push(5 + i);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj');

  for (let i = 0; i < pageCount; i++) {
    const pageObj = 5 + i;
    const contentObj = 5 + pageCount + i;
    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj`
    );
  }

  for (let i = 0; i < pageCount; i++) {
    const contentObj = 5 + pageCount + i;
    const stream = pages[i];
    const byteLen = Buffer.byteLength(stream, 'latin1');
    objects.push(
      `${contentObj} 0 obj\n<< /Length ${byteLen} >>\nstream\n${stream}\nendstream\nendobj`
    );
  }

  const chunks: string[] = ['%PDF-1.4\n'];
  const offsets: number[] = [0];
  let cursor = Buffer.byteLength(chunks[0], 'latin1');

  for (const objStr of objects) {
    offsets.push(cursor);
    const block = `${objStr}\n`;
    chunks.push(block);
    cursor += Buffer.byteLength(block, 'latin1');
  }

  const xrefOffset = cursor;
  const totalObjects = objects.length + 1;
  chunks.push(`xref\n0 ${totalObjects}\n`);
  chunks.push('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  chunks.push(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return {
    buffer: Buffer.from(chunks.join(''), 'latin1'),
    pageCount,
  };
}
