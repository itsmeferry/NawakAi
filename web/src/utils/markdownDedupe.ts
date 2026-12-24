/**
 * Model kadang mengeluarkan blok kode berpagar yang sama dua kali berturutan
 * (mis. jawaban "siap copas"). Buang duplikat identik yang berurutan —
 * hanya dipisahkan baris kosong — tanpa menyentuh blok yang berbeda atau
 * yang muncul lagi setelah teks lain.
 */
export function dedupeConsecutiveCodeBlocks(text: string): string {
  if (!text || !text.includes('```')) return text;
  const lines = text.split('\n');
  const out: string[] = [];
  let lastBlock: string | null = null;
  let i = 0;
  while (i < lines.length) {
    const fence = lines[i].trim().match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (!fence) {
      if (lines[i].trim()) lastBlock = null;
      out.push(lines[i]);
      i += 1;
      continue;
    }
    const blockLines = [lines[i]];
    i += 1;
    while (i < lines.length && !lines[i].trim().startsWith('```')) {
      blockLines.push(lines[i]);
      i += 1;
    }
    if (i < lines.length) {
      blockLines.push(lines[i]);
      i += 1;
    }
    const block = blockLines.join('\n');
    const normalized = block.replace(/\s+$/g, '');
    if (lastBlock !== null && normalized === lastBlock) {
      // Duplikat identik berurutan: lewati, termasuk baris kosong pemisahnya
      // yang sudah terlanjur masuk ke out.
      while (out.length > 0 && !out[out.length - 1].trim()) out.pop();
      continue;
    }
    lastBlock = normalized;
    out.push(...blockLines);
  }
  return out.join('\n');
}
