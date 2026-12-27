// Retrieval ranking: lexical + intent + confidence + recency + MMR, dengan
// skor semantik embedding opsional (optimasi tahap 2). Fungsi ini tetap
// murni/tanpa I/O; skor embedding dihitung memoryEmbedding.ts dan diteruskan
// sebagai map id -> cosine. Tanpa skor semantik perilakunya persis lexical
// lama (sinonim terbatas + stemming ringan Bahasa Indonesia).

export interface RankableMemory {
  id: string;
  content: string;
  category: 'preference' | 'project' | 'fact' | 'workflow';
  kind?: string | null;
  confidence?: number | null;
  sourceCount?: number | null;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string | null;
}

export interface RankedMemory<T extends RankableMemory> {
  item: T;
  score: number;
}

const STOPWORDS = new Set([
  'yang', 'dan', 'atau', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'ini',
  'itu', 'saya', 'aku', 'kamu', 'apa', 'apakah', 'bagaimana', 'kenapa',
  'mengapa', 'tolong', 'coba', 'dong', 'ya', 'sih', 'kah', 'the', 'a', 'an',
  'is', 'are', 'what', 'how', 'my', 'me', 'i', 'you', 'pengguna', 'user',
  'adalah', 'ialah', 'juga', 'sudah', 'akan', 'ada', 'tidak', 'nggak', 'gak',
]);

const SYNONYMS: Record<string, string[]> = {
  suka: ['favorit', 'kesukaan', 'gemar', 'senang', 'preferred', 'favorite'],
  favorit: ['suka', 'kesukaan', 'gemar', 'senang'],
  nama: ['panggilan', 'name'],
  panggilan: ['nama'],
  tinggal: ['domisili', 'alamat', 'berada', 'live', 'home'],
  domisili: ['tinggal', 'alamat'],
  alamat: ['tinggal', 'domisili'],
  kerja: ['pekerjaan', 'profesi', 'job', 'work'],
  pekerjaan: ['kerja', 'profesi'],
  hp: ['ponsel', 'telepon', 'phone', 'android'],
  ponsel: ['hp', 'telepon', 'phone'],
  proyek: ['project', 'aplikasi', 'app'],
  aplikasi: ['proyek', 'app'],
  jawab: ['jawaban', 'format', 'gaya', 'respon', 'reply'],
  jawaban: ['jawab', 'format', 'gaya'],
  format: ['jawab', 'gaya'],
  bahasa: ['language'],
  alergi: ['allergy'],
  kopi: ['coffee'],
};

function stem(word: string): string {
  let w = word;
  for (const suffix of ['nya', 'lah', 'kah', 'ku', 'mu']) {
    if (w.length > suffix.length + 3 && w.endsWith(suffix)) w = w.slice(0, -suffix.length);
  }
  for (const prefix of ['meng', 'meny', 'men', 'mem', 'ber', 'ter', 'per', 'di', 'ke', 'se']) {
    if (w.length > prefix.length + 3 && w.startsWith(prefix)) {
      w = w.slice(prefix.length);
      break;
    }
  }
  return w;
}

export function memoryTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map(stem)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function expandedQueryTokens(query: string): Map<string, number> {
  const weights = new Map<string, number>();
  for (const token of memoryTokens(query)) {
    weights.set(token, Math.max(weights.get(token) ?? 0, 1));
    for (const synonym of SYNONYMS[token] ?? []) {
      const s = stem(synonym);
      weights.set(s, Math.max(weights.get(s) ?? 0, 0.55));
    }
  }
  return weights;
}

function categoryIntentBoost(queryTokens: Set<string>, category: RankableMemory['category']): number {
  const has = (...words: string[]) => words.some((w) => queryTokens.has(stem(w)));
  if (category === 'preference' && has('suka', 'favorit', 'kesukaan', 'gemar', 'senang')) return 0.12;
  if (category === 'workflow' && has('selalu', 'biasanya', 'format', 'jawab', 'gaya', 'singkat', 'detail')) return 0.12;
  if (category === 'project' && has('proyek', 'aplikasi', 'app', 'repo', 'build')) return 0.1;
  if (category === 'fact' && has('nama', 'tinggal', 'domisili', 'alamat', 'kerja', 'alergi', 'bahasa')) return 0.1;
  return 0;
}

function recencyFactor(item: RankableMemory, now: number): number {
  const updated = Date.parse(item.updatedAt || item.createdAt);
  if (!Number.isFinite(updated)) return 0.9;
  const ageDays = Math.max(0, (now - updated) / 86_400_000);
  const halfLife = item.kind === 'episodic' ? 45 : item.kind === 'procedural' ? 180 : 365;
  return 0.82 + 0.18 * Math.pow(0.5, ageDays / halfLife);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let hit = 0;
  for (const token of a) if (b.has(token)) hit += 1;
  return hit / (a.size + b.size - hit);
}

export function rankMemories<T extends RankableMemory>(
  items: T[],
  query: string,
  topK = 4,
  now = new Date(),
  semanticScores?: Map<string, number> | null
): RankedMemory<T>[] {
  const queryWeights = expandedQueryTokens(query);
  if (queryWeights.size === 0 || topK <= 0) return [];
  const queryTokenSet = new Set(memoryTokens(query));
  const alive = items.filter(
    (item) => !item.expiresAt || Date.parse(item.expiresAt) > now.getTime()
  );
  if (alive.length === 0) return [];

  const tokenSets = alive.map((item) => new Set(memoryTokens(item.content)));
  const docFreq = new Map<string, number>();
  for (const set of tokenSets) {
    for (const token of set) docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
  }

  const scored = alive.map((item, index) => {
    const tokens = tokenSets[index];
    let weightedHits = 0;
    let weightedTotal = 0;
    for (const [token, weight] of queryWeights) {
      const idf = Math.log(1 + alive.length / (1 + (docFreq.get(token) ?? 0))) + 0.35;
      weightedTotal += weight * idf;
      if (tokens.has(token)) weightedHits += weight * idf;
    }
    const coverage = weightedTotal > 0 ? weightedHits / weightedTotal : 0;
    const semantic = Math.min(1, Math.max(0, semanticScores?.get(item.id) ?? 0));
    // Item tanpa tumpang-tindih kata tetap bisa terambil bila makna sangat
    // dekat; ambang tinggi agar embedding tidak mengangkat item tak relevan.
    if (coverage <= 0 && semantic < 0.62) return null;

    const normalizedQuery = query.toLowerCase().trim();
    const phraseBoost =
      normalizedQuery.length >= 8 && item.content.toLowerCase().includes(normalizedQuery)
        ? 0.15
        : 0;
    const confidence = Math.min(1, Math.max(0, item.confidence ?? 0.6));
    const sourceBoost = Math.min(0.08, Math.log1p(Math.max(0, (item.sourceCount ?? 1) - 1)) * 0.03);
    const kindBoost = item.kind === 'semantic' || item.kind === 'procedural' ? 0.03 : 0;
    const semanticBoost = semantic >= 0.62 ? (semantic - 0.62) * 1.1 : semantic * 0.18;
    const score =
      (coverage + semanticBoost + phraseBoost + categoryIntentBoost(queryTokenSet, item.category) + sourceBoost + kindBoost) *
      (0.75 + confidence * 0.35) *
      recencyFactor(item, now.getTime());
    return { item, score, tokens };
  }).filter((row): row is NonNullable<typeof row> => row !== null && row.score >= 0.08);

  // MMR: item nyaris duplikat tidak memenuhi semua slot konteks.
  const selected: Array<{ item: T; score: number; tokens: Set<string> }> = [];
  const pool = [...scored].sort((a, b) => b.score - a.score);
  while (selected.length < topK && pool.length > 0) {
    let bestIndex = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < pool.length; i += 1) {
      const redundancy = selected.reduce(
        (max, chosen) => Math.max(max, jaccard(pool[i].tokens, chosen.tokens)),
        0
      );
      const value = pool[i].score - redundancy * 0.35;
      if (value > bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }
    selected.push(pool.splice(bestIndex, 1)[0]);
  }

  return selected.map(({ item, score }) => ({
    item,
    score: Number(score.toFixed(4)),
  }));
}
