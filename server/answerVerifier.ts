/**
 * T1 Pemeriksa Jawaban Tier 2-3 NawakAi.
 *
 * Di atas verifier heuristik (`verifier.ts`: keamanan, sitasi, struktur),
 * tahap ini memeriksa ISI jawaban draf Tier 2 Berpikir / Tier 3 Agentik
 * dengan satu panggilan model pemeriksa: apakah jawaban menjawab yang
 * ditanya, lengkap, tidak bertentangan dengan dirinya, hitungan/asumsi
 * masuk akal, dan klaim faktual tidak dikarang. Bila pemeriksa menemukan
 * masalah nyata, satu panggilan perbaikan menulis ulang jawaban dengan
 * temuan itu sebagai instruksi; hasil perbaikan hanya diterima pemanggil
 * bila QA heuristiknya tidak lebih buruk dari draf.
 *
 * Jujur soal batas: pemeriksa adalah model penyedia yang sama jalurnya
 * (bukan model frontier terlatih khusus), jadi ini mengurangi kesalahan
 * yang terlihat, bukan jaminan kebenaran. Bila pemeriksa tidak tersedia
 * (penyedia gagal/format tak terbaca), draf dikirim apa adanya dan
 * statusnya dinyatakan `tidak-terperiksa` — tidak pernah diklaim lolos.
 */

export type AnswerVerifierStatus =
  | 'lolos'
  | 'diperbaiki'
  | 'tidak-terperiksa'
  | 'dilewati';

export interface AnswerVerifierIssue {
  jenis: string;
  detail: string;
}

export interface AnswerVerifierVerdict {
  verdict: 'ok' | 'perlu_perbaikan';
  issues: AnswerVerifierIssue[];
}

export interface AnswerVerifierResult {
  status: AnswerVerifierStatus;
  /** Jawaban akhir (hasil perbaikan bila diterima di sini, selain itu draf). */
  output: string;
  issues: AnswerVerifierIssue[];
  /** Catatan jujur untuk trace QA/qaNotes. */
  note: string;
}

export type AnswerGenerateFn = (prompt: string) => Promise<{
  text: string;
  routeSource: string;
}>;

const VERIFY_MODES = new Set(['thinking_agent', 'agentic_full', 'nawak_clone_11_stage']);

/**
 * Gerbang T1: hanya Tier 2-3 (thinking/agentic/clone), bukan jalur cepat
 * Tier 0-1 dan bukan Voice (latensi). Draf sangat pendek tidak diperiksa
 * isi (QA heuristik sudah menangani), reformat verbatim tidak diubah.
 */
export function shouldVerifyAnswer(params: {
  executionMode: string;
  intent: string;
  output: string;
  isReformatTask?: boolean;
  preferLowLatency?: boolean;
  envValue?: string;
}): boolean {
  if ((params.envValue ?? process.env.ANSWER_VERIFIER_ENABLED)?.trim().toLowerCase() === 'false') {
    return false;
  }
  if (!VERIFY_MODES.has(params.executionMode)) return false;
  if (params.intent === 'voice') return false;
  if (params.isReformatTask || params.preferLowLatency) return false;
  return (params.output || '').trim().length >= 200;
}

export function buildAnswerVerifierPrompt(params: {
  userPrompt: string;
  draft: string;
  citations?: Array<{ title: string; domain: string; snippet?: string }>;
}): string {
  const sourceBlock = params.citations?.length
    ? `\n\nDaftar sumber yang tersedia untuk jawaban ini:\n${params.citations
        .map((c, i) => `[${i + 1}] ${c.title} (${c.domain})\n${(c.snippet || '').slice(0, 300)}`)
        .join('\n\n')}`
    : '';
  return (
    'Kamu pemeriksa jawaban NawakAi. Periksa draf jawaban terhadap permintaan pengguna. ' +
    'Cari HANYA masalah nyata: (1) tidak menjawab yang ditanya atau melenceng, ' +
    '(2) bagian permintaan yang belum dijawab, (3) pertentangan di dalam jawaban sendiri, ' +
    '(4) hitungan/asumsi yang jelas salah, (5) klaim faktual/angka yang dikarang atau ' +
    'tidak tertelusur ke daftar sumber bila ada, (6) kesimpulan yang tidak mengikuti alasannya. ' +
    'Jangan menandai gaya bahasa, panjang, atau pilihan kata sebagai masalah. ' +
    'Bila tidak ada masalah nyata, nyatakan ok.\n\n' +
    'Balas HANYA JSON valid tanpa teks lain, format: ' +
    '{"verdict":"ok","issues":[]} atau ' +
    '{"verdict":"perlu_perbaikan","issues":[{"jenis":"tidak_menjawab|belum_lengkap|bertentangan|hitungan_salah|klaim_dikarang|kesimpulan_lemah","detail":"penjelasan singkat spesifik"}]} ' +
    'dengan maksimal 5 issues.\n\n' +
    `Permintaan pengguna:\n${params.userPrompt.slice(0, 4000)}\n\n` +
    `Draf jawaban:\n${params.draft.slice(0, 12000)}${sourceBlock}`
  );
}

export function buildAnswerRepairPrompt(params: {
  userPrompt: string;
  draft: string;
  issues: AnswerVerifierIssue[];
}): string {
  const issueList = params.issues
    .map((issue, i) => `${i + 1}. [${issue.jenis}] ${issue.detail}`)
    .join('\n');
  return (
    'Perbaiki jawaban NawakAi berikut berdasarkan temuan pemeriksa. ' +
    'Pertahankan bagian yang sudah benar, bahasa, dan struktur jawaban; ' +
    'perbaiki hanya masalah yang disebut. Jangan mengarang sumber, angka, ' +
    'atau fakta baru; bila klaim tidak bisa dipastikan, lunakkan atau hapus klaim itu. ' +
    'Pertahankan penanda sitasi [n] yang sudah benar. ' +
    'Kembalikan jawaban utuh hasil perbaikan saja, tanpa menyebut pemeriksa atau proses perbaikan.\n\n' +
    `Permintaan pengguna:\n${params.userPrompt.slice(0, 4000)}\n\n` +
    `Temuan pemeriksa:\n${issueList}\n\n` +
    `Jawaban draf:\n${params.draft.slice(0, 12000)}`
  );
}

/** Parse putusan pemeriksa; format tak terbaca = null (tidak diklaim lolos). */
export function parseAnswerVerifierVerdict(text: string): AnswerVerifierVerdict | null {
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
  if (record.verdict !== 'ok' && record.verdict !== 'perlu_perbaikan') return null;
  const rawIssues = Array.isArray(record.issues) ? record.issues : [];
  const issues: AnswerVerifierIssue[] = rawIssues
    .filter(
      (issue): issue is Record<string, unknown> =>
        Boolean(issue) && typeof issue === 'object'
    )
    .map((issue) => ({
      jenis: typeof issue.jenis === 'string' && issue.jenis.trim() ? issue.jenis.trim().slice(0, 40) : 'lainnya',
      detail: typeof issue.detail === 'string' ? issue.detail.trim().slice(0, 300) : '',
    }))
    .filter((issue) => issue.detail.length > 0)
    .slice(0, 5);
  if (record.verdict === 'perlu_perbaikan' && issues.length === 0) return null;
  return { verdict: record.verdict, issues };
}

/**
 * Jalankan pemeriksa + maksimal satu perbaikan. Kegagalan pemeriksa
 * tidak menggagalkan jawaban: draf tetap dikirim dengan status jujur.
 */
export async function verifyAnswerWithModel(params: {
  userPrompt: string;
  draft: string;
  citations?: Array<{ title: string; domain: string; snippet?: string }>;
  generate: AnswerGenerateFn;
}): Promise<AnswerVerifierResult> {
  let verdict: AnswerVerifierVerdict | null = null;
  try {
    const check = await params.generate(
      buildAnswerVerifierPrompt({
        userPrompt: params.userPrompt,
        draft: params.draft,
        citations: params.citations,
      })
    );
    if (check.routeSource !== 'local-safe') {
      verdict = parseAnswerVerifierVerdict(check.text);
    }
  } catch {
    verdict = null;
  }
  if (!verdict) {
    return {
      status: 'tidak-terperiksa',
      output: params.draft,
      issues: [],
      note: 'Pemeriksa jawaban Tier 2-3 tidak tersedia kali ini; jawaban dikirim tanpa pemeriksaan isi tambahan.',
    };
  }
  if (verdict.verdict === 'ok') {
    return {
      status: 'lolos',
      output: params.draft,
      issues: [],
      note: 'Pemeriksa jawaban Tier 2-3: isi jawaban lolos pemeriksaan (menjawab permintaan, tanpa pertentangan/klaim karangan yang terlihat).',
    };
  }
  try {
    const repair = await params.generate(
      buildAnswerRepairPrompt({
        userPrompt: params.userPrompt,
        draft: params.draft,
        issues: verdict.issues,
      })
    );
    if (repair.routeSource !== 'local-safe' && repair.text.trim().length >= 20) {
      return {
        status: 'diperbaiki',
        output: repair.text.trim(),
        issues: verdict.issues,
        note: `Pemeriksa jawaban Tier 2-3 menemukan ${verdict.issues.length} masalah isi (${verdict.issues.map((i) => i.jenis).join(', ')}); jawaban diperbaiki sekali sebelum dikirim.`,
      };
    }
  } catch {
    // Jatuh ke tidak-terperiksa di bawah: temuan ada, perbaikan gagal.
  }
  return {
    status: 'tidak-terperiksa',
    output: params.draft,
    issues: verdict.issues,
    note: `Pemeriksa jawaban Tier 2-3 menemukan ${verdict.issues.length} masalah isi tetapi perbaikan tidak tersedia; jawaban draf dikirim apa adanya.`,
  };
}
