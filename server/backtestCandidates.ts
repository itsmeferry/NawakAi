// Fase 3: belajar dari kegagalan backtest + koreksi user.
// Kegagalan TIDAK langsung mengubah prompt/routing (tanpa self-modifying):
// ia menjadi kandidat dataset berstatus 'pending' yang ditinjau manusia,
// lalu masuk golden dataset lewat PR yang di-ACC Ferry.
import crypto from 'node:crypto';

export type CandidateSource = 'golden_failure' | 'live_failure' | 'user_correction';
export type CandidateStatus = 'pending' | 'accepted' | 'rejected';

export interface DatasetCandidate {
  id: string;
  source: CandidateSource;
  category: string;
  prompt: string;
  expected: string;
  actual: string;
  reasons: string[];
  status: CandidateStatus;
  occurrences: number;
  firstSeenAt: string;
  lastSeenAt: string;
  suggestedAction: string;
}

const SECRET_RE =
  /(ghp_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{12,}|AIza[0-9A-Za-z_-]{12,}|sk-[A-Za-z0-9]{16,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_RE = /(\+?62|0)8\d{7,12}\b/g;
const LONG_DIGITS_RE = /\b\d{12,}\b/g;

/** Redaksi rahasia/PII sebelum kandidat disimpan atau dilaporkan. */
export function redactCandidateText(text: string, maxLen = 500): string {
  return String(text ?? '')
    .replace(SECRET_RE, '[REDACTED]')
    .replace(EMAIL_RE, '[email]')
    .replace(PHONE_RE, '[telepon]')
    .replace(LONG_DIGITS_RE, '[angka]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function candidateId(source: CandidateSource, category: string, prompt: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(`${source}|${category}|${prompt.toLowerCase().trim()}`)
    .digest('hex')
    .slice(0, 12);
  return `cand-${hash}`;
}

function suggestedActionFor(category: string, source: CandidateSource): string {
  if (source === 'user_correction') {
    return 'Tinjau koreksi user; bila valid, jadikan kasus golden kategori jawaban/routing lewat PR.';
  }
  if (category.includes('walikan') || category.includes('daerah')) {
    return 'Perkaya kamus normalisasi daerah/Walikan, lalu tambahkan prompt ini ke golden dataset.';
  }
  if (category.includes('image')) {
    return 'Periksa pipeline gambar/provider; kasus ini kandidat golden voice_task/routing gambar.';
  }
  if (category.includes('skill')) {
    return 'Periksa deteksi @skill/activeSkill; jadikan kasus golden skill_mention.';
  }
  return 'Periksa routing/prompt untuk kategori ini; jadikan kasus golden setelah diperbaiki.';
}

export interface FailureInput {
  source: Exclude<CandidateSource, 'user_correction'>;
  category: string;
  prompt: string;
  expected: string;
  actual: string;
  reasons: string[];
}

export function candidateFromFailure(input: FailureInput, now = new Date().toISOString()): DatasetCandidate {
  const prompt = redactCandidateText(input.prompt);
  return {
    id: candidateId(input.source, input.category, prompt),
    source: input.source,
    category: input.category,
    prompt,
    expected: redactCandidateText(input.expected),
    actual: redactCandidateText(input.actual),
    reasons: input.reasons.map((r) => redactCandidateText(r, 200)).slice(0, 5),
    status: 'pending',
    occurrences: 1,
    firstSeenAt: now,
    lastSeenAt: now,
    suggestedAction: suggestedActionFor(input.category, input.source),
  };
}

export function candidateFromCorrection(input: {
  prompt: string;
  answer: string;
  correction?: string;
  rating?: string;
}, now = new Date().toISOString()): DatasetCandidate {
  const prompt = redactCandidateText(input.prompt);
  return {
    id: candidateId('user_correction', 'jawaban', prompt),
    source: 'user_correction',
    category: 'jawaban',
    prompt,
    expected: redactCandidateText(input.correction || '(user menandai jawaban kurang sesuai)'),
    actual: redactCandidateText(input.answer),
    reasons: [input.rating === 'dislike' ? 'User menekan 👎 pada jawaban ini.' : 'Koreksi eksplisit dari user.'],
    status: 'pending',
    occurrences: 1,
    firstSeenAt: now,
    lastSeenAt: now,
    suggestedAction: suggestedActionFor('jawaban', 'user_correction'),
  };
}

/**
 * Gabung kandidat baru ke daftar lama: id sama = occurrences naik,
 * status tinjauan manusia (accepted/rejected) tidak pernah direset.
 */
export function mergeCandidates(
  existing: DatasetCandidate[],
  incoming: DatasetCandidate[]
): DatasetCandidate[] {
  const byId = new Map(existing.map((c) => [c.id, { ...c }]));
  for (const cand of incoming) {
    const prev = byId.get(cand.id);
    if (!prev) {
      byId.set(cand.id, cand);
    } else {
      prev.occurrences += 1;
      prev.lastSeenAt = cand.lastSeenAt;
      prev.actual = cand.actual;
      prev.reasons = cand.reasons;
    }
  }
  return [...byId.values()].sort((a, b) => b.occurrences - a.occurrences || a.id.localeCompare(b.id));
}
