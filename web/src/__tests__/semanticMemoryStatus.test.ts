import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

describe('T6 status memori semantik jujur', () => {
  it('pengaturan menampilkan saklar, biaya, dan pagar sensitif', () => {
    const src = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
    assert.match(src, /Memori semantik: aktif/);
    assert.match(src, /memori sensitif tidak pernah dikirim/);
    assert.match(src, /MEMORY_EMBEDDING_ENABLED=true/);
    assert.match(src, /tanpa biaya embedding/);
  });
});
