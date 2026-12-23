import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAggregatedImageErrorMessage,
  extractGeminiInlineImage,
  extractOpenAiImageData,
} from '../imagePipeline.ts';
import { parseBingRssItems } from '../webSearch.ts';

describe('Bing RSS fallback parser', () => {
  it('parses items, decodes entities and CDATA, strips tags', () => {
    const xml = `<?xml version="1.0"?><rss><channel>
      <item><title>Berita &amp; Teknologi</title><link>https://example.com/a?x=1&amp;y=2</link>
      <description><![CDATA[Ringkasan <b>penting</b> &amp; terbaru]]></description></item>
      <item><title><![CDATA[Judul &#8212; Kedua]]></title><link>https://news.example.org/b</link>
      <description>Deskripsi &quot;kedua&quot;</description></item>
      <item><title>Tanpa link valid</title><link>ftp://example.com/c</link><description>x</description></item>
    </channel></rss>`;
    const items = parseBingRssItems(xml);
    assert.equal(items.length, 2);
    assert.equal(items[0].title, 'Berita & Teknologi');
    assert.equal(items[0].url, 'https://example.com/a?x=1&y=2');
    assert.equal(items[0].snippet, 'Ringkasan penting & terbaru');
    assert.equal(items[1].title, 'Judul — Kedua');
    assert.equal(items[1].snippet, 'Deskripsi "kedua"');
  });

  it('respects limit and dedupes urls', () => {
    const item = (n: number) =>
      `<item><title>T${n}</title><link>https://example.com/${n}</link><description>d${n}</description></item>`;
    const xml = `<rss><channel>${item(1)}${item(1)}${item(2)}${item(3)}</channel></rss>`;
    const items = parseBingRssItems(xml, 2);
    assert.equal(items.length, 2);
    assert.deepEqual(
      items.map((i) => i.url),
      ['https://example.com/1', 'https://example.com/2']
    );
  });

  it('returns empty array for garbage xml', () => {
    assert.deepEqual(parseBingRssItems('<html>bukan rss</html>'), []);
  });
});

describe('aggregated image error message', () => {
  it('lists every provider with its reason in Indonesian', () => {
    const msg = buildAggregatedImageErrorMessage(
      [
        { provider: 'Cloudflare', reason: 'HTTP 403 token tidak valid' },
        { provider: 'OmniRoute', reason: 'HTTP 503 akun upstream tidak aktif' },
        { provider: 'Gemini', reason: 'kuota habis' },
        { provider: 'OpenAI', reason: 'belum terkonfigurasi di server' },
      ],
      'generate'
    );
    assert.match(msg, /^Semua layanan gambar gagal: /);
    assert.match(msg, /Cloudflare \(HTTP 403/);
    assert.match(msg, /OmniRoute \(HTTP 503/);
    assert.match(msg, /Gemini \(kuota habis\)/);
    assert.match(msg, /OpenAI \(belum terkonfigurasi/);
  });

  it('edit mode states the original image is not replaced', () => {
    const msg = buildAggregatedImageErrorMessage(
      [{ provider: 'Gemini', reason: 'timeout 45 detik' }],
      'edit'
    );
    assert.match(msg, /Gambar asli tidak diganti/);
  });
});

describe('image response parsers', () => {
  it('extracts Gemini inlineData image part', () => {
    const b64 = Buffer.from('fake-png-bytes').toString('base64');
    const out = extractGeminiInlineImage({
      candidates: [
        {
          content: {
            parts: [
              { text: 'berikut gambarnya' },
              { inlineData: { data: b64, mimeType: 'image/jpeg' } },
            ],
          },
        },
      ],
    });
    assert.ok(out);
    assert.equal(out.mimeType, 'image/jpeg');
    assert.equal(out.ext, 'jpg');
    assert.equal(out.buffer.toString(), 'fake-png-bytes');
  });

  it('returns null when Gemini response has no image part', () => {
    assert.equal(
      extractGeminiInlineImage({ candidates: [{ content: { parts: [{ text: 'halo' }] } }] }),
      null
    );
    assert.equal(extractGeminiInlineImage(null), null);
  });

  it('extracts OpenAI b64_json and url forms', () => {
    assert.deepEqual(extractOpenAiImageData({ data: [{ b64_json: 'abc' }] }), {
      b64: 'abc',
      url: undefined,
    });
    assert.deepEqual(extractOpenAiImageData({ data: [{ url: 'https://example.com/i.png' }] }), {
      b64: undefined,
      url: 'https://example.com/i.png',
    });
    assert.equal(extractOpenAiImageData({ data: [] }), null);
    assert.equal(extractOpenAiImageData(null), null);
  });
});
