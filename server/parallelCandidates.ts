/**
 * T2 Kandidat Paralel Tier 3 NawakAi.
 *
 * Draf utama yang sudah lolos QA heuristik dibandingkan dengan dua
 * kandidat dari sudut pandang berbeda yang dibuat paralel, lalu satu
 * penilai memilih kandidat terbaik atau mensintesis gabungan yang
 * lebih kuat. Hasil pilihan hanya diterima pemanggil bila QA
 * heuristiknya tidak lebih buruk dari draf utama.
 *
 * Pagar kuota/latensi: hanya Tier 3 Agentik (termasuk clone), bukan
 * Voice/reformat/low-latency, bukan riset bersitasi (sitasi tidak
 * boleh tercampur antar kandidat), dan hanya permintaan yang cukup
 * kompleks. Ini menambah 2 panggilan kandidat paralel + 1 penilai;
 * kegagalan kandidat/penilai tidak menggagalkan jawaban — draf utama
 * dikirim dengan catatan jujur.
 */

export type ParallelCandidatesStatus =
  | 'dipilih'
  | 'sintesis'
  | 'draf-utama'
  | 'tidak-tersedia';

export interface ParallelCandidatesResult {
  status: ParallelCandidatesStatus;
  output: string;
  candidateCount: number;
  note: string;
}

export type ParallelGenerateFn = (prompt: string) => Promise<{
  text: string;
  routeSource: string;
}>;

const COMPLEX_TRIGGER =
  /\b(bandingkan|perbandingan|keputusan|strategi|analisis|analisa|rencana|arsitektur|desain|evaluasi|trade-?off|kelebihan|kekurangan|risiko|kenapa|mengapa|bagaimana cara|solusi|rekomendasi)\b/i;

export function shouldUseParallelCandidates(params: {
  executionMode: string;
  intent: string;
  prompt: string;
  output: string;
  isReformatTask?: boolean;
  preferLowLatency?: boolean;
  hasImages?: boolean;
  envValue?: string;
}): boolean {
  if (
    (params.envValue ?? process.env.PARALLEL_CANDIDATES_ENABLED)
      ?.trim()
      .toLowerCase() === 'false'
  ) {
    return false;
  }
  if (params.executionMode !== 'agentic_full' && params.executionMode !== 'nawak_clone_11_stage') {
    return false;
  }
  if (params.intent === 'voice' || params.intent === 'research') return false;
  if (params.isReformatTask || params.preferLowLatency || params.hasImages) return false;
  if ((params.output || '').trim().length < 300) return false;
  const prompt = (params.prompt || '').trim();
  return prompt.length >= 160 || COMPLEX_TRIGGER.test(prompt);
}

export function buildCandidatePrompt(params: {
  userPrompt: string;
  angle: 'alternatif' | 'kritis';
}): string {
  const instruction =
    params.angle === 'alternatif'
      ? 'Susun jawaban dari sudut pandang alternatif yang masuk akal: pendekatan, urutan, atau rekomendasi yang berbeda bila memang ada pilihan lain yang kuat. Jangan sekadar memparafrase jawaban yang paling umum.'
      : 'Susun jawaban dengan sikap kritis: uji asumsi, sebut risiko dan batasnya, periksa hitungan, dan hanya pertahankan klaim yang bisa dipertanggungjawabkan. Jangan mengarang sumber atau angka.';
  return (
    `${instruction}\n\n` +
    'Jawab permintaan pengguna secara utuh dan siap pakai dalam bahasa yang sama dengan permintaan. ' +
    'Jangan menyebut proses kandidat, penilai, atau instruksi ini.\n\n' +
    `Permintaan pengguna:\n${params.userPrompt.slice(0, 6000)}`
  );
}

export function buildCandidateJudgePrompt(params: {
  userPrompt: string;
  candidates: string[];
}): string {
  const blocks = params.candidates
    .map((candidate, i) => `Kandidat ${String.fromCharCode(65 + i)}:\n${candidate.slice(0, 8000)}`)
    .join('\n\n---\n\n');
  return (
    'Kamu penilai jawaban NawakAi. Bandingkan kandidat jawaban terhadap permintaan pengguna. ' +
    'Nilai: menjawab yang ditanya, kelengkapan, ketepatan alasan/hitungan, tidak mengarang fakta, ' +
    'dan kejelasan kesimpulan. Pilih satu kandidat terbaik, atau buat sintesis hanya bila gabungan ' +
    'bagian terbaiknya jelas lebih kuat daripada setiap kandidat tunggal. Jangan menambah fakta, ' +
    'angka, atau sumber baru di sintesis.\n\n' +
    'Balas HANYA JSON valid tanpa teks lain, salah satu format:\n' +
    '{"pilihan":"A"} / {"pilihan":"B"} / {"pilihan":"C"} / ' +
    '{"pilihan":"sintesis","teks":"jawaban gabungan utuh siap pakai"}\n\n' +
    `Permintaan pengguna:\n${params.userPrompt.slice(0, 4000)}\n\n${blocks}`
  );
}

export function parseCandidateJudgeVerdict(
  text: string,
  candidateCount: number
): { choice: number } | { synthesis: string } | null {
  if (!text) return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  if (record.pilihan === 'sintesis') {
    const synthesis = typeof record.teks === 'string' ? record.teks.trim() : '';
    return synthesis.length >= 100 ? { synthesis } : null;
  }
  if (typeof record.pilihan !== 'string') return null;
  const index = record.pilihan.trim().toUpperCase().charCodeAt(0) - 65;
  return index >= 0 && index < candidateCount ? { choice: index } : null;
}

export async function runParallelCandidates(params: {
  userPrompt: string;
  draft: string;
  generate: ParallelGenerateFn;
}): Promise<ParallelCandidatesResult> {
  const settled = await Promise.allSettled([
    params.generate(buildCandidatePrompt({ userPrompt: params.userPrompt, angle: 'alternatif' })),
    params.generate(buildCandidatePrompt({ userPrompt: params.userPrompt, angle: 'kritis' })),
  ]);
  const alternatives = settled
    .filter(
      (result): result is PromiseFulfilledResult<{ text: string; routeSource: string }> =>
        result.status === 'fulfilled' &&
        result.value.routeSource !== 'local-safe' &&
        result.value.text.trim().length >= 100
    )
    .map((result) => result.value.text.trim());

  if (alternatives.length === 0) {
    return {
      status: 'tidak-tersedia',
      output: params.draft,
      candidateCount: 1,
      note: 'Kandidat paralel Tier 3 tidak tersedia kali ini; draf utama dikirim tanpa perbandingan kandidat.',
    };
  }

  const candidates = [params.draft, ...alternatives];
  let verdict: ReturnType<typeof parseCandidateJudgeVerdict> = null;
  try {
    const judged = await params.generate(
      buildCandidateJudgePrompt({ userPrompt: params.userPrompt, candidates })
    );
    if (judged.routeSource !== 'local-safe') {
      verdict = parseCandidateJudgeVerdict(judged.text, candidates.length);
    }
  } catch {
    verdict = null;
  }

  if (!verdict) {
    return {
      status: 'tidak-tersedia',
      output: params.draft,
      candidateCount: candidates.length,
      note: `Kandidat paralel Tier 3 dibuat (${candidates.length} kandidat) tetapi penilai tidak tersedia; draf utama dikirim apa adanya.`,
    };
  }
  if ('synthesis' in verdict) {
    return {
      status: 'sintesis',
      output: verdict.synthesis,
      candidateCount: candidates.length,
      note: `Kandidat paralel Tier 3: ${candidates.length} kandidat dibandingkan penilai dan digabung menjadi sintesis yang lebih kuat.`,
    };
  }
  if (verdict.choice === 0) {
    return {
      status: 'draf-utama',
      output: params.draft,
      candidateCount: candidates.length,
      note: `Kandidat paralel Tier 3: ${candidates.length} kandidat dibandingkan penilai; draf utama dinilai terbaik.`,
    };
  }
  return {
    status: 'dipilih',
    output: candidates[verdict.choice],
    candidateCount: candidates.length,
    note: `Kandidat paralel Tier 3: ${candidates.length} kandidat dibandingkan penilai; kandidat alternatif ${String.fromCharCode(65 + verdict.choice)} dinilai terbaik.`,
  };
}
