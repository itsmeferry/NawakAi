import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { serverConfig } from '../config.ts';
import {
  addMemory,
  buildOptInMemoryBlock,
  clearAllMemories,
  deleteMemory,
  getMemorySnapshot,
  isMemoryEnabled,
  listMemories,
  memoryStorageMode,
  retrieveOptInMemories,
  setMemoryConsent,
  updateMemory,
} from '../memoryStore.ts';

// Unique user per test: the in-process fallback store is module-global, so
// tests must never share a userId.
const freshUser = () => `test-memory-${crypto.randomUUID()}`;

// In the test environment Supabase is not configured, so storage must be
// reported honestly as in-process 'memory'. If a developer runs these tests
// with Supabase env set, only assert a valid mode instead of polluting /
// depending on a real database.
function assertStorageMode(storage: string): void {
  if (!serverConfig.supabaseEnabled) {
    assert.equal(storage, 'memory');
  } else {
    assert.ok(storage === 'supabase' || storage === 'memory');
  }
}

describe('opt-in memory consent gating', () => {
  it('rejects add and returns empty list/retrieve while consent is off (default)', async () => {
    const userId = freshUser();
    assert.equal(await isMemoryEnabled(userId), false);

    const out = await addMemory({ userId, content: 'Saya suka kopi tubruk tanpa gula' });
    assert.equal(out.ok, false);
    assert.equal(out.enabled, false);
    assertStorageMode(out.storage);

    assert.deepEqual(await listMemories(userId), []);
    assert.deepEqual(await retrieveOptInMemories(userId, 'kopi tubruk'), []);

    const snapshot = await getMemorySnapshot(userId);
    assert.equal(snapshot.enabled, false);
    assert.deepEqual(snapshot.items, []);
    assertStorageMode(snapshot.storage);
  });

  it('adds, lists, updates, and retrieves relevant items after opt-in', async () => {
    const userId = freshUser();
    const consent = await setMemoryConsent(userId, true);
    assert.equal(consent.enabled, true);
    assertStorageMode(consent.storage);
    assert.equal(await isMemoryEnabled(userId), true);

    const kopi = await addMemory({
      userId,
      content: 'Saya suka kopi tubruk tanpa gula di pagi hari',
      category: 'preference',
    });
    assert.equal(kopi.ok, true);
    assert.equal(kopi.enabled, true);
    assertStorageMode(kopi.storage);
    assert.ok(kopi.item?.id.startsWith('mem_'));

    const proyek = await addMemory({
      userId,
      content: 'Proyek NawakAi memakai Capacitor untuk Android',
      category: 'project',
    });
    assert.equal(proyek.ok, true);

    const listed = await listMemories(userId);
    assert.equal(listed.length, 2);

    const hits = await retrieveOptInMemories(userId, 'kopi apa yang saya suka pagi hari?');
    assert.ok(hits.length >= 1);
    assert.equal(hits[0]?.id, kopi.item?.id);
    assert.ok((hits[0]?.score ?? 0) > 0);

    // Irrelevant query retrieves nothing.
    assert.deepEqual(await retrieveOptInMemories(userId, 'resep rendang padang'), []);

    const updated = await updateMemory(userId, kopi.item!.id, 'Saya suka kopi sanger hangat');
    assert.equal(updated?.item.content, 'Saya suka kopi sanger hangat');
    assertStorageMode(updated!.storage);

    const removed = await deleteMemory(userId, proyek.item!.id);
    assert.equal(removed.deleted, true);
    assert.equal((await listMemories(userId)).length, 1);
  });

  it('revoking consent blocks list/retrieve/add but keeps items until explicit clear', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Bahasa favorit saya adalah Bahasa Indonesia' });

    const revoked = await setMemoryConsent(userId, false);
    assert.equal(revoked.enabled, false);
    assert.equal(await isMemoryEnabled(userId), false);
    assert.deepEqual(await listMemories(userId), []);
    assert.deepEqual(await retrieveOptInMemories(userId, 'bahasa favorit'), []);
    const rejected = await addMemory({ userId, content: 'memory baru saat consent mati' });
    assert.equal(rejected.ok, false);

    // Items are retained: re-enabling restores them.
    await setMemoryConsent(userId, true);
    assert.equal((await listMemories(userId)).length, 1);

    // Clear after re-enable erases them for good.
    const cleared = await clearAllMemories(userId);
    assert.equal(cleared.cleared, 1);
    assertStorageMode(cleared.storage);
    assert.deepEqual(await listMemories(userId), []);
  });

  it('clear while consent is off deletes retained items', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Catatan yang harus bisa dihapus kapan saja' });
    await setMemoryConsent(userId, false);

    const cleared = await clearAllMemories(userId);
    assert.equal(cleared.cleared, 1);

    // Even after re-enabling, nothing comes back.
    await setMemoryConsent(userId, true);
    assert.deepEqual(await listMemories(userId), []);
    assert.deepEqual(await retrieveOptInMemories(userId, 'catatan dihapus'), []);
  });

  it('reports storage mode honestly via probe', async () => {
    const userId = freshUser();
    assertStorageMode(await memoryStorageMode(userId));
    await setMemoryConsent(userId, true);
    assertStorageMode(await memoryStorageMode(userId));
  });

  it('isolates memory per user', async () => {
    const alice = freshUser();
    const bob = freshUser();
    await setMemoryConsent(alice, true);
    const added = await addMemory({ userId: alice, content: 'Alice tinggal di Malang' });
    assert.equal(added.ok, true);

    // Bob never opted in and sees nothing of Alice's memory.
    assert.equal(await isMemoryEnabled(bob), false);
    assert.deepEqual(await listMemories(bob), []);
    assert.deepEqual(await retrieveOptInMemories(bob, 'tinggal di Malang'), []);

    // Even after opting in, Bob cannot list, edit, or delete Alice's item.
    await setMemoryConsent(bob, true);
    assert.deepEqual(await listMemories(bob), []);
    assert.equal(await updateMemory(bob, added.item!.id, 'diubah Bob'), null);
    assert.equal((await deleteMemory(bob, added.item!.id)).deleted, false);
    assert.equal((await clearAllMemories(bob)).cleared, 0);

    // Alice's item is untouched.
    const aliceItems = await listMemories(alice);
    assert.equal(aliceItems.length, 1);
    assert.equal(aliceItems[0]?.content, 'Alice tinggal di Malang');
  });
});

describe('light fast_agent chat memory block', () => {
  it('injects relevant memory only when enabled + consent on', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Saya suka kopi tubruk tanpa gula di pagi hari' });

    const on = await buildOptInMemoryBlock({
      userId, query: 'kopi apa yang cocok pagi hari?', enabled: true,
    });
    assert.equal(on.count, 1);
    assert.match(on.block, /kopi tubruk/);

    const off = await buildOptInMemoryBlock({
      userId, query: 'kopi pagi hari', enabled: false,
    });
    assert.deepEqual(off, { block: '', count: 0 });
  });

  it('guest/anon and revoked consent get no memory', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Bahasa favorit saya Bahasa Indonesia' });

    for (const guestId of [undefined, null, '']) {
      assert.deepEqual(
        await buildOptInMemoryBlock({ userId: guestId, query: 'bahasa favorit', enabled: true }),
        { block: '', count: 0 }
      );
    }

    await setMemoryConsent(userId, false);
    assert.deepEqual(
      await buildOptInMemoryBlock({ userId, query: 'bahasa favorit', enabled: true }),
      { block: '', count: 0 }
    );
  });

  it('caps item count and total characters', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    for (let i = 0; i < 5; i += 1) {
      await addMemory({ userId, content: `kopi catatan ${i} ${'panjang '.repeat(60)}` });
    }
    const capped = await buildOptInMemoryBlock({
      userId, query: 'kopi catatan panjang', enabled: true, topK: 3, maxChars: 300,
    });
    assert.ok(capped.count >= 1 && capped.count <= 3);
    const itemText = capped.block.replace(/^\n\n\[Konteks[^:]*:\n/, '').replace(/\]$/, '');
    const payloadChars = itemText.split('\n').reduce((n, l) => n + l.replace(/^- /, '').length, 0);
    assert.ok(payloadChars <= 300, `payload ${payloadChars} > 300`);
  });

  it('retrieval failure degrades to empty block, never throws', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'kopi tubruk pagi' });
    const out = await buildOptInMemoryBlock({
      userId,
      query: null as unknown as string,
      enabled: true,
    });
    assert.deepEqual(out, { block: '', count: 0 });
  });
});
