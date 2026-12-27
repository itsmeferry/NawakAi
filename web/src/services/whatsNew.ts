// Segmen "Apa yang Baru": teks deskripsi dipertahankan persis, hanya
// kata kunci hal yang diupdate ditandai highlight untuk diwarnai tema aktif.

export interface WhatsNewSegment {
  text: string;
  highlight: boolean;
}

// Frasa hal yang diupdate yang diwarnai bila muncul di deskripsi.
const HIGHLIGHT_PHRASES = [
  'Tagline resmi',
  'README dan 13 banner SVG',
  'Deep Burgundy',
  'Timeline berpikir global',
  'NawakNgobrol',
  'NawakStudio',
  'NawakVoice',
  'validasi output Studio',
  'Asset mata terpusat',
  '111 file',
  'Buat Prompt',
  'warna tema aktif',
  'satu lokasi resmi',
];

function cleanBullet(line: string): string {
  return line
    .replace(/^[-*•]+\s*/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s*\(PR\s*#\d+\)/gi, '')
    .replace(/\s*\bPR\s*#\d+\b/gi, '')
    .replace(/;\s*verifier[^.;]*\.?/gi, '')
    .replace(/,?\s*provider diputuskan sekali[^.;]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function highlightPhrases(segments: WhatsNewSegment[]): WhatsNewSegment[] {
  const out: WhatsNewSegment[] = [];
  for (const seg of segments) {
    if (seg.highlight) {
      out.push(seg);
      continue;
    }
    let rest = seg.text;
    while (rest) {
      let bestIdx = -1;
      let bestPhrase = '';
      for (const phrase of HIGHLIGHT_PHRASES) {
        const idx = rest.indexOf(phrase);
        if (idx >= 0 && (bestIdx < 0 || idx < bestIdx)) {
          bestIdx = idx;
          bestPhrase = phrase;
        }
      }
      // Kutipan “...” dan @mention juga hal yang diupdate.
      const quoted = rest.match(/“[^”]+”|@[\p{L}\p{N}_]+/u);
      if (quoted?.index !== undefined && (bestIdx < 0 || quoted.index < bestIdx)) {
        bestIdx = quoted.index;
        bestPhrase = quoted[0];
      }
      if (bestIdx < 0) {
        out.push({ text: rest, highlight: false });
        break;
      }
      if (bestIdx > 0) out.push({ text: rest.slice(0, bestIdx), highlight: false });
      out.push({ text: bestPhrase, highlight: true });
      rest = rest.slice(bestIdx + bestPhrase.length);
    }
  }
  return out.filter((s) => s.text.length > 0);
}

/** Satu bullet catatan rilis -> segmen; gabungan teksnya = deskripsi bersih. */
export function parseWhatsNewBullet(line: string): WhatsNewSegment[] {
  const cleaned = cleanBullet(line);
  const segments: WhatsNewSegment[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    if (m.index > last) segments.push({ text: cleaned.slice(last, m.index), highlight: false });
    segments.push({ text: m[1] ?? m[2] ?? '', highlight: true });
    last = m.index + m[0].length;
  }
  if (last < cleaned.length) segments.push({ text: cleaned.slice(last), highlight: false });
  return highlightPhrases(segments);
}

export function whatsNewPlainText(segments: WhatsNewSegment[]): string {
  return segments.map((s) => s.text).join('');
}

/** Catatan rilis mentah -> maks 4 bullet bersegmen. */
export function parseWhatsNewNotes(rawNotes: string): WhatsNewSegment[][] {
  return rawNotes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[-*•]\s+/.test(line))
    .map(parseWhatsNewBullet)
    .filter((segments) => {
      const text = whatsNewPlainText(segments);
      return text.length >= 6 && !text.startsWith('http');
    })
    .slice(0, 4);
}
