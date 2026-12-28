import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compactHistory,
  summarizedTurnCount,
  COMPACTION_SUMMARY_MAX_CHARS,
} from '../contextCompaction.ts';
import { sanitizeHistory } from '../inputSanitize.ts';

const turn = (role: string, content: string) => ({ role, content });

test('di bawah ambang history tidak berubah persis', () => {
  const history = Array.from({ length: 14 }, (_, i) =>
    turn(i % 2 ? 'assistant' : 'user', `pesan nomor ${i} yang cukup panjang`)
  );
  const result = compactHistory(history, {
    maxTurns: 14,
    makeSummaryTurn: (summary) => turn('user', summary),
  });
  assert.equal(result.compacted, false);
  assert.deepEqual(result.history, history);
  assert.deepEqual(
    sanitizeHistory(history),
    history.map((t) => ({ role: t.role, content: t.content }))
  );
});

test('di atas ambang: ringkasan memuat tujuan/keputusan/fakta/sisa, turn terbaru utuh', () => {
  const old = [
    turn('user', 'Saya mau merencanakan pembukaan warung kopi kecil di Malang bulan depan.'),
    turn('assistant', 'Baik, kita susun rencananya bertahap mulai dari modal dan lokasi.'),
    turn('user', 'Diputuskan nama warungnya Kopi Nawak dan warna burgundy sebagai identitas.'),
    turn('assistant', 'Catatan penting: modal awal yang tersedia totalnya 25 juta rupiah.'),
    turn('user', 'Nanti perlu survei lokasi dan belum selesai mengurus izin usaha.'),
    turn('assistant', 'Siap, survei lokasi masuk daftar berikutnya setelah izin beres.'),
  ];
  const recent = Array.from({ length: 13 }, (_, i) =>
    turn(i % 2 ? 'assistant' : 'user', `turn terbaru ${i} isi utuh tidak diringkas`)
  );
  const history = sanitizeHistory([...old, ...recent]);
  assert.equal(history.length, 14);
  assert.equal(summarizedTurnCount(history[0]), 6);
  assert.match(history[0].content, /Tujuan awal/);
  assert.match(history[0].content, /Kopi Nawak/);
  assert.match(history[0].content, /Keputusan yang sudah diambil/);
  assert.match(history[0].content, /25 juta/);
  assert.match(history[0].content, /Pekerjaan belum selesai/);
  assert.match(history[0].content, /izin usaha/);
  assert.deepEqual(history.slice(1), recent);
});

test('pasangan tool call/tool result tidak terpisah di batas ringkas', () => {
  const turns = [
    ...Array.from({ length: 5 }, (_, i) => turn('user', `konteks lama ${i} cukup panjang`)),
    turn('assistant', 'Memanggil tool riset-web untuk mencari data terbaru.'),
    turn('tool', '[hasil tool] data riset https://example.com/sumber snippet panjang sekali'),
    ...Array.from({ length: 12 }, (_, i) => turn('user', `turn sesudah tool ${i} cukup panjang`)),
  ];
  const result = compactHistory(turns, {
    maxTurns: 14,
    makeSummaryTurn: (summary) => turn('user', summary),
  });
  assert.equal(result.compacted, true);
  const roles = result.history.map((t) => t.role);
  const toolIdx = roles.indexOf('tool');
  assert.ok(toolIdx > 0, 'hasil tool ikut utuh di turn terbaru');
  assert.match(result.history[toolIdx - 1].content, /Memanggil tool/);
});

test('PII dan secret tidak masuk ringkasan, sumber riset diprune jadi URL', () => {
  const old = [
    turn('user', 'Hubungi saya di ferry@example.com atau 081234567890 untuk lanjutannya nanti.'),
    turn('assistant', 'Catatan: token: sk-1234567890abcdefghij jangan dibagikan ke siapa pun.'),
    turn('assistant', 'Hasil riset ada di https://example.com/artikel dengan snippet yang sangat panjang.'),
    turn('user', 'Diputuskan lanjut memakai rencana awal saja untuk tahap ini.'),
    turn('assistant', 'Baik, rencana awal kita pegang dan sisanya menyusul kemudian.'),
    turn('user', 'Nanti perlu cek ulang angka modalnya sebelum mulai eksekusi.'),
  ];
  const recent = Array.from({ length: 13 }, (_, i) => turn('user', `turn terbaru ${i} cukup panjang`));
  const history = sanitizeHistory([...old, ...recent]);
  const summary = history[0].content;
  assert.ok(!summary.includes('ferry@example.com'));
  assert.ok(!summary.includes('081234567890'));
  assert.ok(!summary.includes('sk-1234567890abcdefghij'));
  assert.match(summary, /https:\/\/example\.com\/artikel/);
});

test('history sangat panjang tetap dalam batas turn dan karakter', () => {
  const history = sanitizeHistory(
    Array.from({ length: 200 }, (_, i) => ({
      role: i % 2 ? 'assistant' : 'user',
      content: `turn ${i} ` + 'isi panjang yang berulang '.repeat(60),
    }))
  );
  assert.ok(history.length <= 14);
  const total = history.reduce((sum, t) => sum + t.content.length, 0);
  assert.ok(total <= 64_000, `total ${total} melebihi anggaran`);
  assert.ok(history[0].content.length <= COMPACTION_SUMMARY_MAX_CHARS);
  assert.match(history[history.length - 1].content, /turn 199/);
});
