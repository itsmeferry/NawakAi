import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildGeminiVisionParts,
  buildVisionMessages,
  MAX_VISION_IMAGES,
  parseVisionImages,
} from '../omnirouteClient.ts';

const tinyPng = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64');

describe('vision image validation & provider shaping', () => {
  it('accepts data URL and raw base64, normalizes jpg', () => {
    const { images, skipped } = parseVisionImages([
      { name: 'a.png', dataUrl: `data:image/png;base64,${tinyPng}` },
      { name: 'b.jpg', mimeType: 'image/jpg', dataBase64: tinyPng },
    ]);
    assert.equal(images.length, 2);
    assert.equal(images[1].mimeType, 'image/jpeg');
    assert.equal(skipped.length, 0);
  });

  it('skips unsupported format, oversize, broken base64, and extras honestly', () => {
    const big = 'A'.repeat(Math.ceil((4 * 1024 * 1024 + 300) * 4 / 3 / 4) * 4);
    const many = Array.from({ length: MAX_VISION_IMAGES + 2 }, (_, i) => ({
      name: `f${i}.png`, mimeType: 'image/png', dataBase64: tinyPng,
    }));
    const { images, skipped } = parseVisionImages([
      { name: 'x.heic', mimeType: 'image/heic', dataBase64: tinyPng },
      { name: 'big.png', mimeType: 'image/png', dataBase64: big },
      { name: 'bad.png', mimeType: 'image/png', dataBase64: '!!!bukan-base64!!!' },
      ...many,
    ]);
    assert.equal(images.length, MAX_VISION_IMAGES);
    assert.equal(skipped.length, 5);
    assert.match(skipped[0].reason, /belum didukung/);
    assert.match(skipped[1].reason, /4 MB/);
    assert.match(skipped[2].reason, /rusak/);
    assert.match(skipped[3].reason, /batas 4 gambar/);
  });

  it('shapes OpenAI-compatible content parts on last user message only', () => {
    const msgs = buildVisionMessages(
      [
        { role: 'system', content: 'sys' },
        { role: 'user', content: 'lama' },
        { role: 'assistant', content: 'jawab' },
        { role: 'user', content: 'gambar apa ini?' },
      ],
      [{ name: 'a.png', mimeType: 'image/png', dataBase64: tinyPng }]
    );
    assert.equal(msgs[1].content, 'lama');
    const last = msgs[3].content as Array<{ type: string; image_url?: { url: string } }>;
    assert.equal(last[0].type, 'text');
    assert.equal(last[1].type, 'image_url');
    assert.match(last[1].image_url!.url, /^data:image\/png;base64,/);
  });

  it('shapes Gemini inlineData parts', () => {
    const parts = buildGeminiVisionParts('lihat ini', [
      { mimeType: 'image/jpeg', dataBase64: tinyPng },
    ]);
    assert.deepEqual(parts[0], { text: 'lihat ini' });
    assert.deepEqual(parts[1], { inlineData: { mimeType: 'image/jpeg', data: tinyPng } });
  });

  it('text-only messages unchanged', () => {
    const input = [{ role: 'user' as const, content: 'halo' }];
    assert.deepEqual(buildVisionMessages(input, []), input);
    assert.deepEqual(parseVisionImages(undefined), { images: [], skipped: [] });
  });
});
