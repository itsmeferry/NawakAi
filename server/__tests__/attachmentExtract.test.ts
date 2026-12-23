import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, deflateSync } from 'node:zlib';
import { extractAttachmentBuffer } from '../attachmentExtract.ts';

/** Zip minimal (deflate) untuk fixture DOCX/XLSX. */
function makeZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBuf = Buffer.from(name);
    const data = Buffer.from(content);
    const compressed = deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, compressed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);
    offset += 30 + nameBuf.length + compressed.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, eocd]);
}

describe('attachment extraction', () => {
  it('extracts DOCX paragraphs', () => {
    const zip = makeZip({
      'word/document.xml':
        '<w:document><w:body><w:p><w:r><w:t>Halo &amp; selamat</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>Paragraf kedua</w:t></w:r></w:p></w:body></w:document>',
    });
    const result = extractAttachmentBuffer('surat.docx', zip);
    assert.equal(result.status, 'ready');
    assert.match(result.extractedText, /Halo & selamat\nParagraf kedua/);
  });

  it('extracts XLSX shared strings and values as rows', () => {
    const zip = makeZip({
      'xl/sharedStrings.xml': '<sst><si><t>Produk</t></si><si><t>Kopi</t></si></sst>',
      'xl/worksheets/sheet1.xml':
        '<worksheet><sheetData><row><c t="s"><v>0</v></c><c><v>95000</v></c></row>' +
        '<row><c t="s"><v>1</v></c><c><v>12</v></c></row></sheetData></worksheet>',
    });
    const result = extractAttachmentBuffer('tabel.xlsx', zip);
    assert.equal(result.status, 'ready');
    assert.match(result.extractedText, /Produk\t95000/);
    assert.match(result.extractedText, /Kopi\t12/);
  });

  it('extracts text from a simple FlateDecode PDF', () => {
    const stream = deflateSync(Buffer.from('BT /F1 12 Tf (Halo dunia dari PDF teks sederhana ini) Tj ET'));
    const pdf = Buffer.concat([
      Buffer.from('%PDF-1.4\n1 0 obj<</Length 999/Filter/FlateDecode>>stream\n'),
      stream,
      Buffer.from('\nendstream endobj\n%%EOF'),
    ]);
    const result = extractAttachmentBuffer('dokumen.pdf', pdf);
    assert.notEqual(result.status, 'unavailable');
    assert.match(result.extractedText, /Halo dunia dari PDF/);
  });

  it('is honest about unreadable formats', () => {
    const result = extractAttachmentBuffer('arsip.zip', Buffer.from('PKxxxx'));
    assert.equal(result.status, 'unavailable');
    assert.equal(result.extractedText, '');
    const badPdf = extractAttachmentBuffer('pindai.pdf', Buffer.from('%PDF-1.4 tanpa stream teks'));
    assert.equal(badPdf.status, 'unavailable');
  });
});
