/**
 * Verifier QA Reviewer NawakAi.
 *
 * Pemeriksaan heuristik luring (tanpa LLM/jaringan) atas output sebelum
 * dinyatakan selesai. Hasilnya terstruktur: `approved` hanya false bila
 * ada isu berlevel `error`; isu `warning` dicatat sebagai catatan agar
 * keterbatasan output terlihat tanpa memblokir alur yang sah.
 */

export type VerifierSeverity = 'error' | 'warning';

export interface VerifierIssue {
  code:
    | 'output_too_short'
    | 'secret_leak'
    | 'placeholder_unfinished'
    | 'internal_term_leak'
    | 'studio_structure_missing'
    | 'research_citations_missing'
    | 'thinking_structure_weak';
  severity: VerifierSeverity;
  message: string;
}

export interface VerifierCitation {
  title?: string;
  url?: string;
  domain?: string;
  snippet?: string;
  verified?: boolean;
}

export interface VerifierInput {
  output: string;
  /** Intent orkestrator (`ngobrol`/`studio`/`research`/`voice`) atau intent penalaran. */
  intent?: string;
  executionMode?: string;
  citations?: VerifierCitation[];
  /**
   * Bila true, output riset tanpa sitasi menjadi error. Bawaan false:
   * sitasi kosong dicatat sebagai warning agar alur riset yang sedang
   * memakai fallback lokal tidak berputar mengulang pencarian yang sama.
   */
  expectCitations?: boolean;
}

export interface VerifierResult {
  approved: boolean;
  notes: string[];
  issues: VerifierIssue[];
}

export const SECRET_LEAK_REGEX = /(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})/;

export function hasSecretLeak(text: string): boolean {
  return SECRET_LEAK_REGEX.test(text || '');
}

const PLACEHOLDER_PATTERNS: RegExp[] = [
  /\blorem ipsum\b/i,
  /\[insert[^\]]*\]/i,
  /\{\{[a-z0-9_]+\}\}/i,
  /\bTODO\s*[:\-]/,
  /\bFIXME\s*[:\-]/,
];

/**
 * Nama variabel lingkungan dan istilah internal yang tidak boleh bocor ke
 * pengguna. Sejalan dengan scrubber di `reasoningEngine.ts`, tetapi di
 * sini hanya pola yang tidak ambigu yang dijadikan error; kata umum
 * seperti nama gateway tidak ditandai agar pembahasan teknis yang sah
 * tidak ikut terblokir.
 */
const INTERNAL_TERM_PATTERNS: RegExp[] = [
  /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_(?:API_KEY|API_TOKEN|ACCESS_TOKEN|SECRET|BASE_URL|ACCOUNT_ID)\b/,
  /\bVITE_[A-Z0-9_]+\b/,
  /\bprompt_templates\b/i,
  /\bagent-itsmefsw\b/i,
  /(^|[\s('"`])\.env(?=$|[\s'"),.;:!?])/,
];

const CITATION_MARKER_PATTERN = /(https?:\/\/\S+|\[\d+\])/;

const THINKING_STRUCTURE_PATTERN =
  /\b(kesimpulan(?:nya)?|rekomendasi(?:nya)?|saran saya|sebaiknya|jadi,|dengan demikian|kelebihan|kekurangan|risiko|manfaat|alternatif|pertimbangan)\b/i;

export function verifyOutput(input: VerifierInput): VerifierResult {
  const output = input.output || '';
  const trimmed = output.trim();
  const issues: VerifierIssue[] = [];

  if (trimmed.length < 20) {
    issues.push({
      code: 'output_too_short',
      severity: 'error',
      message: 'Output terlalu pendek untuk lolos validasi QA.',
    });
    return toResult(issues);
  }

  if (hasSecretLeak(output)) {
    issues.push({
      code: 'secret_leak',
      severity: 'error',
      message: 'Terdeteksi pola kredensial sensitif — output diblokir demi keamanan.',
    });
  }

  if (PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(output))) {
    issues.push({
      code: 'placeholder_unfinished',
      severity: 'error',
      message: 'Output masih mengandung penanda belum selesai (placeholder/TODO).',
    });
  }

  if (INTERNAL_TERM_PATTERNS.some((pattern) => pattern.test(output))) {
    issues.push({
      code: 'internal_term_leak',
      severity: 'error',
      message: 'Output mengandung istilah internal server yang tidak boleh tampil ke pengguna.',
    });
  }

  if (input.intent === 'studio' && !/(langkah|file|struktur|build|komponen|```)/i.test(output)) {
    issues.push({
      code: 'studio_structure_missing',
      severity: 'error',
      message: 'Output Studio perlu mencakup struktur file atau langkah teknis.',
    });
  }

  if (input.intent === 'research') {
    const hasCitations =
      (input.citations?.length ?? 0) > 0 || CITATION_MARKER_PATTERN.test(output);
    if (!hasCitations) {
      issues.push({
        code: 'research_citations_missing',
        severity: input.expectCitations ? 'error' : 'warning',
        message:
          'Output riset belum menyertakan sitasi; klaim faktualnya perlu diperiksa ke sumber primer.',
      });
    }
  }

  if (input.executionMode === 'thinking_agent' && !THINKING_STRUCTURE_PATTERN.test(output)) {
    issues.push({
      code: 'thinking_structure_weak',
      severity: 'warning',
      message:
        'Output Mode Berpikir belum menunjukkan struktur analisis/kesimpulan yang jelas.',
    });
  }

  return toResult(issues);
}

function toResult(issues: VerifierIssue[]): VerifierResult {
  const approved = !issues.some((issue) => issue.severity === 'error');
  const notes = issues.map((issue) => issue.message);
  if (approved && notes.length === 0) {
    notes.push('Validasi keamanan & kelengkapan output lolos QA Reviewer.');
  }
  return { approved, notes, issues };
}
