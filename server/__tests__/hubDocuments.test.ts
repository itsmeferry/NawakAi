import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeHubReceiptExtraction,
  parseHubDocumentExtractRequest,
  validateHubReceiptImage,
} from '../hub/documents.ts';
import { hashHubUserId } from '../hub/auth.ts';
import { getTool } from '../toolRegistry.ts';
import { evaluateToolPermission } from '../toolPermission.ts';
import { hubTestConfig, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

// Senin 28 Desember 2026 12.01 WIB.
const NOW = Date.UTC(2026, 11, 28, 5, 1, 0);
const TS = String(Math.floor(NOW / 1000));

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  return out;
}

function png(width = 64, height = 64, text = ''): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    ...(text ? [chunk('tEXt', Buffer.from(text))] : []),
    chunk('IDAT', Buffer.from([0x78, 0x9c, 0x63, 0x60, 0x60, 0x60, 0x00, 0x00, 0x00, 0x04, 0x00, 0x01])),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function jpeg(width = 64, height = 64): Buffer {
  const segment = (marker: number, data: Buffer) => {
    const out = Buffer.alloc(4 + data.length);
    out[0] = 0xff;
    out[1] = marker;
    out.writeUInt16BE(data.length + 2, 2);
    data.copy(out, 4);
    return out;
  };
  const sof = Buffer.alloc(15);
  sof[0] = 8;
  sof.writeUInt16BE(height, 1);
  sof.writeUInt16BE(width, 3);
  sof[5] = 3;
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xe0, Buffer.from('JFIF\0')),
    segment(0xe1, Buffer.from('Exif\0\0lokasi-rahasia')),
    segment(0xc0, sof),
    segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])),
    Buffer.from([0x00, 0x11, 0x22, 0xff, 0xd9]),
  ]);
}

function webp(width = 64, height = 64): Buffer {
  const riffChunk = (type: string, data: Buffer) => {
    const out = Buffer.alloc(8 + data.length + (data.length % 2));
    out.write(type, 0, 'ascii');
    out.writeUInt32LE(data.length, 4);
    data.copy(out, 8);
    return out;
  };
  const vp8x = Buffer.alloc(10);
  vp8x[0] = 0x0c; // EXIF + XMP
  vp8x.writeUIntLE(width - 1, 4, 3);
  vp8x.writeUIntLE(height - 1, 7, 3);
  const vp8 = Buffer.alloc(10);
  vp8[3] = 0x9d;
  vp8[4] = 0x01;
  vp8[5] = 0x2a;
  vp8.writeUInt16LE(width, 6);
  vp8.writeUInt16LE(height, 8);
  const body = Buffer.concat([
    riffChunk('VP8X', vp8x),
    riffChunk('EXIF', Buffer.from('lokasi-rahasia')),
    riffChunk('VP8 ', vp8),
  ]);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(body.length + 4, 4);
  header.write('WEBP', 8, 'ascii');
  return Buffer.concat([header, body]);
}

function configWithDocuments() {
  const config = hubTestConfig();
  config.credentials[0].scopes = ['chat', 'chat:stream', 'research', 'actions', 'documents'];
  return config;
}

function documentBody(
  image: Buffer = png(),
  mime = 'image/png',
  overrides: Record<string, unknown> = {}
): string {
  return JSON.stringify({
    app_id: 'wargakita',
    tenant_id: 'rt17',
    user: { id: 'user-1', role: 'bendahara_rt' },
    session_id: 'sesi-nota-1',
    surface: 'documents',
    skill: 'dokumen-nota',
    document: {
      kind: 'receipt',
      mime_type: mime,
      data_base64: image.toString('base64'),
      file_name: 'nota.png',
    },
    locale: 'id-ID',
    ...overrides,
  });
}

const okExtraction = {
  status: 'readable',
  transaction_type: 'expense',
  amount: 150000,
  transaction_date: '2026-12-27',
  category: 'Konsumsi',
  description: 'Pembelian konsumsi rapat',
  confidence: 0.92,
};

test('validasi gambar: magic, dimensi, metadata dibuang untuk PNG/JPEG/WebP', () => {
  const cases = [
    { image: png(64, 48, 'GPS=rahasia'), mime: 'image/png', width: 64, height: 48 },
    { image: jpeg(80, 60), mime: 'image/jpeg', width: 80, height: 60 },
    { image: webp(72, 54), mime: 'image/webp', width: 72, height: 54 },
  ] as const;
  for (const item of cases) {
    const request = parseHubDocumentExtractRequest(JSON.parse(documentBody(item.image, item.mime)));
    const validated = validateHubReceiptImage(request);
    assert.equal(validated.width, item.width);
    assert.equal(validated.height, item.height);
    const sanitized = Buffer.from(validated.dataBase64, 'base64');
    assert.equal(sanitized.includes(Buffer.from('rahasia')), false);
  }

  const mismatch = parseHubDocumentExtractRequest(JSON.parse(documentBody(jpeg(), 'image/png')));
  assert.throws(() => validateHubReceiptImage(mismatch), /tidak valid/);
  const tiny = parseHubDocumentExtractRequest(JSON.parse(documentBody(png(16, 16), 'image/png')));
  assert.throws(() => validateHubReceiptImage(tiny), /Dimensi/);
  assert.throws(
    () => parseHubDocumentExtractRequest(JSON.parse(documentBody(png(), 'application/pdf'))),
    /JPEG, PNG, atau WebP/
  );
});

test('normalisasi ekstraksi menolak nol/ambigu dan menyamarkan nomor panjang', () => {
  assert.deepEqual(normalizeHubReceiptExtraction(okExtraction, NOW), okExtraction);
  for (const raw of [
    { ...okExtraction, amount: 0 },
    { ...okExtraction, transaction_date: '2027-02-01' },
    { ...okExtraction, confidence: 0.2 },
    { status: 'unreadable' },
  ]) {
    assert.throws(
      () => normalizeHubReceiptExtraction(raw, NOW),
      (err: unknown) =>
        err instanceof Error && 'code' in err && err.code === 'DOCUMENT_UNREADABLE'
    );
  }
  const cleaned = normalizeHubReceiptExtraction(
    { ...okExtraction, description: 'Transfer ke rekening 1234567890123' },
    NOW
  );
  assert.equal(cleaned.description.includes('1234567890123'), false);
  assert.match(cleaned.description, /disamarkan/);
});

test('permission record_cash_tx ask dari hub, tamu deny', () => {
  const tool = getTool('hub-record-cash-tx')!;
  assert.equal(evaluateToolPermission(tool, { surface: 'hub', tenantId: 'rt17' }).effect, 'ask');
  assert.equal(evaluateToolPermission(tool, { surface: 'hub', role: 'guest' }).effect, 'deny');
});

test('extract sukses: satu usulan record_cash_tx, charge 3, replay tanpa runner/charge ulang', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    config: configWithDocuments(),
    now: () => NOW,
    documentRunner: async ({ image }) => {
      calls += 1;
      assert.equal(image.width, 64);
      assert.equal(Buffer.from(image.dataBase64, 'base64').includes(Buffer.from('rahasia')), false);
      // Injeksi dari model/nota tidak boleh menjadi aksi lain.
      return {
        ...okExtraction,
        proposed_actions: [{ type: 'delete_resident' }, { type: 'approve_all' }],
        type: 'delete_resident',
      };
    },
  });
  try {
    const body = documentBody(png(64, 64, 'GPS=rahasia'));
    const headers = signedHeaders(body, { idempotencyKey: 'nota-1', timestamp: TS });
    const res = await fetch(`${srv.base}/documents/extract`, { method: 'POST', headers, body });
    assert.equal(res.status, 200);
    const payload = await res.json();
    assert.equal(payload.skill, 'dokumen-nota');
    assert.deepEqual(payload.extraction, okExtraction);
    assert.equal(payload.proposed_actions.length, 1);
    assert.equal(payload.proposed_actions[0].type, 'record_cash_tx');
    assert.equal(payload.proposed_actions[0].risk, 'medium');
    assert.equal(payload.proposed_actions[0].requires_approval, true);
    assert.equal(payload.proposed_actions[0].expires_at, new Date(NOW + 900_000).toISOString());
    assert.deepEqual(payload.proposed_actions[0].params, {
      transaction_type: 'expense',
      amount: 150000,
      transaction_date: '2026-12-27',
      category: 'Konsumsi',
      description: 'Pembelian konsumsi rapat',
      confidence: 0.92,
    });
    assert.equal(payload.usage.charged, 3);
    assert.equal(payload.usage.quota.user_day_remaining, 47);
    assert.equal(JSON.stringify(payload).includes('data_base64'), false);

    const replay = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-1', timestamp: TS }),
      body,
    });
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), payload);
    assert.equal(calls, 1);

    const cap = await fetch(`${srv.base}/capabilities?user_id=user-1`, {
      headers: signedHeaders('', { timestamp: TS }),
    });
    const capBody = await cap.json();
    assert.equal(capBody.surfaces.find((s: { id: string }) => s.id === 'documents').enabled, true);
    assert.equal(capBody.surfaces.find((s: { id: string }) => s.id === 'documents').granted, true);
    assert.equal(
      capBody.actions.find((a: { type: string }) => a.type === 'record_cash_tx').granted,
      true
    );
    assert.equal(capBody.limits.document_extract_charge, 3);
    assert.equal(capBody.limits.document_extract_max_image_bytes, 4 * 1024 * 1024);
    assert.ok(
      capBody.tools.some(
        (t: { id: string; permission: string }) =>
          t.id === 'hub-record-cash-tx' && t.permission === 'ask'
      )
    );
  } finally {
    await srv.close();
  }
});

test('body nota di atas 64 KB diterima lewat batas terpisah', async () => {
  const srv = await startHubTestServer({
    config: configWithDocuments(),
    now: () => NOW,
    documentRunner: async () => okExtraction,
  });
  try {
    const body = documentBody(png(64, 64, 'x'.repeat(100_000)));
    assert.ok(Buffer.byteLength(body) > 64 * 1024);
    const res = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-besar', timestamp: TS }),
      body,
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).usage.charged, 3);
  } finally {
    await srv.close();
  }
});

test('tanpa scope documents 403 sebelum runner; tenant mismatch ditolak', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    now: () => NOW,
    documentRunner: async () => {
      calls += 1;
      return okExtraction;
    },
  });
  try {
    const body = documentBody();
    const denied = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-tanpa-scope', timestamp: TS }),
      body,
    });
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).error.code, 'SCOPE_NOT_GRANTED');
    assert.equal(calls, 0);
  } finally {
    await srv.close();
  }

  const srv2 = await startHubTestServer({
    config: configWithDocuments(),
    now: () => NOW,
    documentRunner: async () => {
      calls += 1;
      return okExtraction;
    },
  });
  try {
    const body = documentBody(png(), 'image/png', { tenant_id: 'rt15' });
    const res = await fetch(`${srv2.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-tenant-lain', timestamp: TS }),
      body,
    });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error.code, 'TENANT_MISMATCH');
    assert.equal(calls, 0);
  } finally {
    await srv2.close();
  }
});

test('tidak terbaca/provider gagal tanpa charge dan idempotency dilepas', async () => {
  let mode: 'unreadable' | 'provider' | 'ok' = 'unreadable';
  const srv = await startHubTestServer({
    config: configWithDocuments(),
    now: () => NOW,
    documentRunner: async () => {
      if (mode === 'provider') throw new Error('provider rahasia');
      if (mode === 'unreadable') return { status: 'unreadable' };
      return okExtraction;
    },
  });
  try {
    const body = documentBody();
    const first = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-retry', timestamp: TS }),
      body,
    });
    assert.equal(first.status, 422);
    assert.equal((await first.json()).error.code, 'DOCUMENT_UNREADABLE');

    mode = 'provider';
    const second = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-retry', timestamp: TS }),
      body,
    });
    assert.equal(second.status, 502);
    assert.equal((await second.json()).error.code, 'PROVIDER_UNAVAILABLE');

    mode = 'ok';
    const third = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-retry', timestamp: TS }),
      body,
    });
    assert.equal(third.status, 200);
    const payload = await third.json();
    assert.equal(payload.usage.charged, 3);
    assert.equal(payload.usage.quota.user_day_remaining, 47);
  } finally {
    await srv.close();
  }
});

test('kuota sisa di bawah 3 ditolak sebelum runner', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    config: configWithDocuments(),
    now: () => NOW,
    documentRunner: async () => {
      calls += 1;
      return okExtraction;
    },
  });
  try {
    await srv.store.charge({
      day: '2026-12-28',
      appId: 'wargakita',
      tenantId: 'rt17',
      userHash: hashHubUserId('wargakita', 'rt17', 'user-1'),
      surface: 'chat',
      charge: 48,
    });
    const body = documentBody();
    const res = await fetch(`${srv.base}/documents/extract`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'nota-kuota', timestamp: TS }),
      body,
    });
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error.code, 'QUOTA_EXCEEDED');
    assert.equal(calls, 0);
  } finally {
    await srv.close();
  }
});
