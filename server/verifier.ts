/**
 * Verifier QA Reviewer NawakAi.
 *
 * Pemeriksaan heuristik luring (tanpa LLM/jaringan) atas output sebelum
 * dinyatakan selesai. Semua isu adalah `error`: `approved` false berarti
 * output ditolak dan pemanggil wajib mengulang loop perbaikan. Bila loop
 * habis, `finalizeVerifiedOutput` memastikan hasil akhir tidak dikirim
 * diam-diam — kasus parah diganti teks aman (`blocked`), sedangkan
 * kekurangan sitasi/struktur dikirim dengan catatan QA yang terlihat
 * (`degraded`).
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
    | 'research_citation_invalid'
    | 'research_citation_marker_invalid'
    | 'research_source_mismatch'
    | 'research_claims_unsupported'
    | 'thinking_structure_weak'
    | 'learning_structure_weak'
    | 'canvas_structure_weak'
    | 'buat_prompt_leak';
  severity: VerifierSeverity;
  message: string;
  /** Klaim spesifik pemicu isu (terpotong), untuk instruksi perbaikan QA. */
  claims?: string[];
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
  /** Template terpasang, mis. `nawak-buat-prompt` untuk cek kebocoran format. */
  templateSlug?: string | null;
  /** Prompt pengguna, agar bagian yang memang diminta tidak ditandai bocor. */
  userPrompt?: string;
}

export type QaStatus = 'approved' | 'degraded' | 'blocked';

export interface VerifierResult {
  approved: boolean;
  /** `approved` bila lolos, `rejected` bila ada isu (wajib loop ulang). */
  status: 'approved' | 'rejected';
  notes: string[];
  issues: VerifierIssue[];
}

export interface FinalizedOutput {
  output: string;
  qaApproved: boolean;
  qaStatus: QaStatus;
  notes: string[];
}

/** Isu parah: output tidak boleh tampil sama sekali, diganti teks aman. */
const BLOCKING_CODES: ReadonlySet<VerifierIssue['code']> = new Set([
  'output_too_short',
  'secret_leak',
  'placeholder_unfinished',
  'internal_term_leak',
]);

const DEGRADED_CAVEATS: Partial<Record<VerifierIssue['code'], string>> = {
  research_citations_missing:
    'sitasi sumber belum dapat diverifikasi, jadi klaim faktual di atas belum terkonfirmasi ke sumber primer — periksa kembali sebelum dijadikan dasar keputusan',
  research_citation_marker_invalid:
    'penanda sitasi di jawaban tidak cocok dengan daftar sumber yang tersedia, jadi rujukan klaimnya belum terkonfirmasi — periksa kembali sebelum dijadikan dasar keputusan',
  research_source_mismatch:
    'tautan sumber di jawaban tidak ditemukan pada daftar sumber hasil pencarian, jadi rujukan klaimnya belum terkonfirmasi — periksa kembali sebelum dijadikan dasar keputusan',
  research_claims_unsupported:
    'sebagian klaim angka/tanggal di jawaban belum ditandai rujukan sumbernya, jadi periksa kembali angka tersebut ke daftar sumber sebelum dijadikan dasar keputusan',
  thinking_structure_weak:
    'struktur analisis dan kesimpulan Mode Berpikir belum terverifikasi, jadi jawaban di atas belum melewati pemeriksaan penalaran penuh',
  learning_structure_weak:
    'struktur belajar bertahap (langkah/contoh/latihan) belum terverifikasi lengkap, jadi periksa kembali urutan materinya',
  canvas_structure_weak:
    'struktur draf dokumen belum terverifikasi lengkap, jadi periksa kembali kerangka dan kelengkapan bagiannya',
  buat_prompt_leak:
    'hasil Buat Prompt belum ringkas satu blok siap salin, jadi periksa kembali sebelum dipakai',
  studio_structure_missing:
    'struktur file/langkah teknis Studio belum terverifikasi lengkap, jadi periksa kembali kelengkapan hasilnya sebelum dipakai',
};

/**
 * Gerbang akhir setelah loop perbaikan habis (atau jalur cepat satu
 * panggilan). Output lolos dikirim utuh; isu parah diganti teks aman;
 * kekurangan sitasi/struktur dikirim dengan catatan QA yang terlihat
 * dan status `degraded` — tidak pernah lolos diam-diam.
 */
export function finalizeVerifiedOutput(
  output: string,
  result: VerifierResult
): FinalizedOutput {
  if (result.approved) {
    return { output, qaApproved: true, qaStatus: 'approved', notes: result.notes };
  }
  if (result.issues.some((issue) => BLOCKING_CODES.has(issue.code))) {
    return {
      output:
        'Maaf, jawaban untuk permintaan ini belum bisa saya tampilkan karena hasil pemeriksaan QA menemukan masalah keamanan/kelengkapan. Silakan kirim ulang permintaannya, atau ubah sedikit rumusnya, dan saya coba lagi.',
      qaApproved: false,
      qaStatus: 'blocked',
      notes: result.notes,
    };
  }
  const caveats = result.issues
    .map((issue) => DEGRADED_CAVEATS[issue.code])
    .filter((text): text is string => Boolean(text));
  const caveat =
    caveats.length > 0
      ? `\n\nCatatan QA NawakAi: ${caveats.join('; ')}.`
      : '\n\nCatatan QA NawakAi: jawaban ini belum lolos pemeriksaan QA penuh.';
  return {
    output: `${output}${caveat}`,
    qaApproved: false,
    qaStatus: 'degraded',
    notes: result.notes,
  };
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

const CITATION_MARKER_PATTERN = /\[(\d+)\]/g;

/**
 * Penanda klaim angka turunan: angka hasil hitungan/konversi dari angka
 * bersumber (mis. per gram dari per ons, selisih/persen dua harga) tidak
 * muncul persis di snippet sumber. Klaim seperti itu sah hanya bila
 * dinyatakan sebagai hitungan DAN menunjuk penanda [n] sumber asalnya
 * yang valid — bukan disajikan seolah dikutip langsung.
 */
const CALCULATION_CLAIM_PATTERN =
  /(hasil hitungan|dihitung dari|perhitungan dari|konversi dari|selisih dari|dikonversi dari)/i;

/** Kalimat klaim tertandai sah: URL sumber, atau [n] valid (kutipan langsung maupun hitungan dari sumber asal). */
function isSupportedClaimSentence(sentence: string, validCitationCount: number): boolean {
  if (/https?:\/\//i.test(sentence)) return true;
  const markers = [...sentence.matchAll(CITATION_MARKER_PATTERN)].map((m) => Number(m[1]));
  // Klaim hitungan tanpa penanda sumber asal sama tidak tertandainya
  // dengan angka bebas; frasa hitungan saja bukan rujukan.
  if (CALCULATION_CLAIM_PATTERN.test(sentence) && markers.length === 0) return false;
  if (markers.length === 0) return false;
  // Penanda di luar daftar sumber tidak mendukung klaim apa pun,
  // termasuk klaim hitungan; error penanda tidak valid tetap terbit.
  return markers.every((n) => n >= 1 && n <= validCitationCount);
}
const OUTPUT_URL_PATTERN = /https?:\/\/[^\s)\]}>"']+/gi;

/** Klaim faktual yang wajib bisa ditelusuri ke sumber: angka, persen, uang, tanggal/tahun. */
const FACTUAL_CLAIM_PATTERN =
  /(\d+(?:[.,]\d+)?\s?%|\bRp\s?\d|\b(?:19|20)\d{2}\b|\d+(?:[.,]\d+)?\s?(?:juta|miliar|triliun|ribu|persen|derajat|km|kg|ton|hektare|dolar|usd)\b)/i;

function normalizeUrlForMatch(raw: string): string {
  return raw
    .trim()
    .replace(/[.,;:!?]+$/, '')
    .replace(/^https?:\/\/(?:www\.)?/i, '')
    .replace(/\/$/, '')
    .toLowerCase();
}

function isValidCitation(citation: VerifierCitation): boolean {
  if (citation.verified === false) return false;
  if (!citation.url) return false;
  try {
    const parsed = new URL(citation.url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const LEARNING_STRUCTURE_PATTERN =
  /(langkah|tahap|contoh|latihan|cek pemahaman|kesalahan umum|konsep inti|^#{1,3}\s|^\d+[.)]\s)/im;

const CANVAS_STRUCTURE_PATTERN =
  /(^#{1,3}\s|^\d+[.)]\s|pembuka|penutup|kerangka|bagian|bab\s|\[isi:)/im;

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
    const citations = input.citations ?? [];
    const validCitations = citations.filter(isValidCitation);
    // Penanda [n] atau URL di teks saja tidak cukup: tanpa daftar sumber
    // hasil pencarian, rujukan itu tidak bisa diverifikasi (bisa karangan).
    if (validCitations.length === 0) {
      issues.push({
        code: 'research_citations_missing',
        severity: 'error',
        message:
          'Output riset belum menyertakan sitasi sumber yang valid dan terverifikasi; klaim faktualnya perlu diperiksa ke sumber primer.',
      });
    } else {
      if (validCitations.length < citations.length) {
        issues.push({
          code: 'research_citation_invalid',
          severity: 'warning',
          message:
            'Sebagian sitasi riset tidak valid atau belum terverifikasi dan tidak dihitung sebagai sumber.',
        });
      }

      const markers = [...output.matchAll(CITATION_MARKER_PATTERN)].map((m) =>
        Number(m[1])
      );
      if (markers.some((n) => n < 1 || n > validCitations.length)) {
        issues.push({
          code: 'research_citation_marker_invalid',
          severity: 'error',
          message:
            'Penanda sitasi [n] di output riset berada di luar daftar sumber yang tersedia.',
        });
      }

      const knownSources = new Set<string>();
      for (const citation of validCitations) {
        knownSources.add(normalizeUrlForMatch(citation.url!));
        try {
          knownSources.add(new URL(citation.url!).hostname.replace(/^www\./, '').toLowerCase());
        } catch {
          // URL sudah divalidasi isValidCitation; abaikan bila gagal parse ulang.
        }
        if (citation.domain) knownSources.add(citation.domain.replace(/^www\./, '').toLowerCase());
      }
      const outputUrls = output.match(OUTPUT_URL_PATTERN) ?? [];
      const unknownUrl = outputUrls.some((raw) => {
        const normalized = normalizeUrlForMatch(raw);
        const host = normalized.split('/')[0];
        return !knownSources.has(normalized) && !knownSources.has(host);
      });
      if (unknownUrl) {
        issues.push({
          code: 'research_source_mismatch',
          severity: 'error',
          message:
            'Output riset memuat tautan sumber yang tidak ada pada daftar sumber hasil pencarian.',
        });
      }

      // Klaim angka/tanggal per kalimat: bila penanda sitasi dipakai,
      // kalimat faktual tanpa penanda adalah inkonsistensi (error, loop
      // perbaikan). Bila tidak ada penanda sama sekali (mis. ringkasan
      // grounding), cukup warning — daftar sumber tetap tampil di UI.
      const sentences = output.split(/(?<=[.!?])\s+|\n+/);
      const unsupportedClaims = sentences.filter(
        (sentence) =>
          FACTUAL_CLAIM_PATTERN.test(sentence) &&
          !isSupportedClaimSentence(sentence, validCitations.length)
      );
      if (unsupportedClaims.length > 0) {
        issues.push({
          code: 'research_claims_unsupported',
          severity: markers.length > 0 ? 'error' : 'warning',
          message: `${unsupportedClaims.length} klaim angka/tanggal di output riset belum ditandai rujukan sumbernya.`,
          claims: unsupportedClaims.slice(0, 8).map((claim) => claim.trim().slice(0, 200)),
        });
      }
    }
  }

  // Canvas/learning memakai lantai thinking_agent, tetapi struktur yang
  // dinilai harus sesuai intent-nya — bukan kata kunci kesimpulan analisis.
  // Sebelumnya output belajar yang baik ditolak berulang kali (loop habis,
  // degraded) hanya karena tidak memuat kata seperti "kesimpulan".
  if (input.intent === 'learning' && !LEARNING_STRUCTURE_PATTERN.test(output)) {
    issues.push({
      code: 'learning_structure_weak',
      severity: 'error',
      message:
        'Output Belajar Terpandu belum menunjukkan struktur bertahap (langkah/contoh/latihan).',
    });
  }

  // Buat Prompt: satu blok kode siap salin, tanpa bocor arsitektur/
  // workflow/email/JSON panjang yang tidak diminta (kasus v0.11.98:
  // "@BuatPrompt untuk ai studio..." dijawab dokumen workflow + email).
  if (input.templateSlug === 'nawak-buat-prompt') {
    const asked = (input.userPrompt || '').toLowerCase();
    const leakPatterns: Array<[RegExp, RegExp]> = [
      [/\barsitektur\b/i, /arsitektur/],
      [/\bworkflow\b/i, /workflow|alur kerja/],
      [/contoh (pesan|email)|subject\s*:/i, /email|pesan untuk tim/],
      [/langkah implementasi|implementasi di/i, /implementasi/],
      [/```json/i, /json/],
    ];
    const leaked = leakPatterns.some(
      ([inOutput, inAsk]) => inOutput.test(output) && !inAsk.test(asked)
    );
    const codeBlocks = (output.match(/```/g) || []).length / 2;
    if (leaked || codeBlocks < 1 || output.length > 4500) {
      issues.push({
        code: 'buat_prompt_leak',
        severity: 'error',
        message:
          'Output Buat Prompt harus satu prompt ringkas dalam satu blok kode siap salin, tanpa arsitektur/workflow/email/JSON yang tidak diminta.',
      });
    }
  }

  if (input.intent === 'canvas' && input.templateSlug !== 'nawak-buat-prompt' && !CANVAS_STRUCTURE_PATTERN.test(output)) {
    issues.push({
      code: 'canvas_structure_weak',
      severity: 'error',
      message: 'Output Kanvas belum menunjukkan struktur draf (judul/bagian) yang jelas.',
    });
  }

  if (
    input.executionMode === 'thinking_agent' &&
    input.intent !== 'learning' &&
    input.intent !== 'canvas' &&
    !THINKING_STRUCTURE_PATTERN.test(output)
  ) {
    issues.push({
      code: 'thinking_structure_weak',
      severity: 'error',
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
  return { approved, status: approved ? 'approved' : 'rejected', notes, issues };
}

const CLAIM_NUMBER_PATTERN = /\d[\d.,]*\d|\d/g;

function normalizeClaimNumber(raw: string): string {
  return raw.replace(/[.,]/g, '').replace(/^0+(?=\d)/, '');
}

function claimNumbers(text: string): Set<string> {
  const numbers = new Set<string>();
  for (const match of text.matchAll(CLAIM_NUMBER_PATTERN)) {
    const normalized = normalizeClaimNumber(match[0]);
    // Angka satu digit terlalu umum untuk pemetaan aman.
    if (normalized.length >= 2) numbers.add(normalized);
  }
  return numbers;
}

/**
 * Penandaan sitasi deterministik sebelum QA: kalimat klaim angka/tanggal
 * tanpa penanda hanya ditandai [n] bila tepat satu sitasi yang
 * judul/snippet-nya memuat angka yang sama persis (ternormalisasi
 * pemisah ribuan/desimal). Cocok ambigu atau tidak cocok dibiarkan
 * apa adanya agar QA tetap menandainya — tidak pernah menebak sumber.
 */
export function annotateUnsupportedClaims(
  output: string,
  citations: VerifierCitation[] = []
): { output: string; annotated: number } {
  const valid = citations.filter(isValidCitation);
  if (!output || valid.length === 0) return { output, annotated: 0 };
  const citationNumbers = valid.map((citation) =>
    claimNumbers(`${citation.title ?? ''} ${citation.snippet ?? ''}`)
  );
  let annotated = 0;
  const parts = output.split(/(?<=[.!?])\s+|\n+/);
  const rebuilt = parts.map((sentence) => {
    if (
      !FACTUAL_CLAIM_PATTERN.test(sentence) ||
      /\[\d+\]/.test(sentence) ||
      /https?:\/\//i.test(sentence)
    ) {
      return sentence;
    }
    const numbers = claimNumbers(sentence);
    if (numbers.size === 0) return sentence;
    const matches = citationNumbers
      .map((set, index) => ({ index, hit: [...numbers].some((n) => set.has(n)) }))
      .filter((entry) => entry.hit);
    if (matches.length !== 1) return sentence;
    annotated += 1;
    const marker = `[${matches[0].index + 1}]`;
    return /[.!?]$/.test(sentence.trimEnd())
      ? sentence.replace(/([.!?])(\s*)$/, ` ${marker}$1$2`)
      : `${sentence} ${marker}`;
  });
  // Pemisah asli (spasi/baris) disederhanakan jadi baris baru antar
  // kalimat hanya bila ada penandaan; tanpa penandaan output utuh.
  return annotated > 0
    ? { output: rebuilt.join('\n'), annotated }
    : { output, annotated: 0 };
}

function isUnsupportedClaimSentence(sentence: string, validCitationCount: number): boolean {
  return (
    FACTUAL_CLAIM_PATTERN.test(sentence) &&
    !isSupportedClaimSentence(sentence, validCitationCount)
  );
}

/** Buang penanda [n] yatim (di luar daftar sumber) dari kalimat yang dipertahankan. */
function stripOrphanMarkers(sentence: string, validCitationCount: number): string {
  return sentence
    .replace(CITATION_MARKER_PATTERN, (whole, n) =>
      Number(n) >= 1 && Number(n) <= validCitationCount ? whole : ''
    )
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.!?,;:])/g, '$1')
    .trim();
}

/**
 * Penghapusan kalimat klaim tak tertandai — gerbang terakhir riset
 * setelah penandaan deterministik dan satu iterasi perbaikan penandaan
 * LLM. Model terbukti tidak selalu patuh format hitungan, jadi kalimat
 * angka/tanggal yang tetap tanpa rujukan sah dihapus server sebelum
 * jawaban dikirim: tidak ada angka tanpa sumber yang lolos dan tidak
 * ada catatan degraded untuk kasus ini. Trade-off sadar: informasi
 * berkurang, tetapi yang tersisa seluruhnya tertelusur ke sumber.
 *
 * Penghapusan per baris agar struktur markdown utuh: bullet/nomor yang
 * kalimatnya habis ikut dibuang (tanpa bullet kosong), baris data tabel
 * yang memuat klaim tak tertandai dibuang utuh dan tabel tanpa baris
 * data tersisa dibuang seluruhnya, judul bagian tanpa isi dibuang.
 * Klaim tertandai valid dan klaim hitungan sah tidak ikut terhapus.
 * Bila sisa jawaban nyaris kosong, fallback ringkasan jujur dari
 * sumber yang tertandai saja.
 */
export function stripUnsupportedClaims(
  output: string,
  citations: VerifierCitation[] = []
): { output: string; removed: number; usedFallback: boolean } {
  const valid = citations.filter(isValidCitation);
  if (!output || valid.length === 0) return { output, removed: 0, usedFallback: false };
  const validCount = valid.length;
  let removed = 0;

  const cleanLineSentences = (text: string): string => {
    const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim());
    const kept: string[] = [];
    for (const sentence of sentences) {
      if (isUnsupportedClaimSentence(sentence, validCount)) {
        removed += 1;
      } else {
        kept.push(stripOrphanMarkers(sentence, validCount));
      }
    }
    return kept.filter(Boolean).join(' ');
  };

  const lines = output.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    // Blok tabel markdown: pertahankan hanya baris data tanpa klaim tak
    // tertandai; header+separator hanya bila ada baris data tersisa.
    if (/^\|.*\|$/.test(trimmed)) {
      const block: string[] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        block.push(lines[i]);
        i += 1;
      }
      i -= 1;
      const isSeparator = (row: string) => /^\|?[\s:|-]+\|?$/.test(row.trim()) && row.includes('-');
      const header = block.length > 1 && isSeparator(block[1]) ? block.slice(0, 2) : [];
      const dataRows = block.slice(header.length);
      const keptRows = dataRows.filter((row) => {
        const cells = row.split('|').map((cell) => cell.trim()).filter(Boolean);
        const bad = cells.some((cell) =>
          cell
            .split(/(?<=[.!?])\s+/)
            .some((sentence) => isUnsupportedClaimSentence(sentence, validCount))
        );
        if (bad) removed += 1;
        return !bad;
      });
      if (keptRows.length > 0) out.push(...header, ...keptRows);
      continue;
    }
    const bullet = trimmed.match(/^([-*+]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      const cleaned = cleanLineSentences(bullet[2]);
      if (cleaned) out.push(`${bullet[1]} ${cleaned}`);
      continue;
    }
    if (/^#{1,6}\s/.test(trimmed)) {
      if (!isUnsupportedClaimSentence(trimmed, validCount)) out.push(line);
      else removed += 1;
      continue;
    }
    const cleaned = cleanLineSentences(trimmed);
    if (cleaned) out.push(cleaned);
  }

  // Judul bagian yang isinya habis terhapus ikut dibuang.
  const pruned = out.filter((line, index) => {
    if (!/^#{1,6}\s/.test(line.trim())) return true;
    const next = out.slice(index + 1).find((candidate) => candidate.trim());
    return Boolean(next) && !/^#{1,6}\s/.test(next!.trim());
  });
  const cleanedOutput = pruned.join('\n').replace(/\n{3,}/g, '\n\n').trim();

  if (removed === 0) return { output, removed: 0, usedFallback: false };

  const meaningful = cleanedOutput.replace(/^#{1,6}\s.*$/gm, '').trim();
  if (meaningful.length >= 60) {
    return { output: cleanedOutput, removed, usedFallback: false };
  }
  // Sisa jawaban nyaris kosong: ringkasan jujur dari sumber tertandai.
  const bullets = valid.slice(0, 5).map((citation, index) => {
    const snippet = (citation.snippet ?? '')
      .replace(/[#>*_`[\]]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200)
      .replace(/[.!?]+$/, '');
    const title = (citation.title ?? citation.domain ?? `Sumber ${index + 1}`).trim();
    return snippet
      ? `- ${title}: ${snippet} [${index + 1}]`
      : `- ${title} [${index + 1}]`;
  });
  return {
    output:
      'Sebagian klaim pada jawaban awal tidak dapat ditelusur ke sumber, ' +
      'jadi yang ditampilkan hanya ringkasan dari sumber yang tersedia:\n\n' +
      bullets.join('\n'),
    removed,
    usedFallback: true,
  };
}

/**
 * Instruksi perbaikan QA yang spesifik: menyebut klaim yang belum
 * tertandai dan meminta penandaan ulang saja, bukan tulis ulang bebas.
 * Klaim berasal dari output yang memang akan tampil ke pengguna;
 * tetap terpotong dan tanpa konteks prompt pengguna.
 */
export function buildCitationRepairInstruction(issues: VerifierIssue[]): string {
  const claims = issues
    .filter((issue) => issue.code === 'research_claims_unsupported')
    .flatMap((issue) => issue.claims ?? [])
    .slice(0, 8);
  const claimList = claims.length
    ? claims.map((claim, i) => `${i + 1}. "${claim}"`).join('\n')
    : '(klaim angka/tanggal tanpa penanda [n])';
  return (
    'Perbaiki HANYA penandaan sitasi pada jawaban riset berikut. ' +
    'Klaim angka/tanggal ini belum ditandai rujukan sumbernya:\n' +
    `${claimList}\n` +
    'Untuk tiap klaim, pilih salah satu: (1) tambahkan penanda [n] di akhir ' +
    'kalimatnya HANYA bila sumber bernomor itu benar-benar memuat ' +
    'angka/tanggal tersebut; (2) bila angka itu hasil hitungan/konversi ' +
    'dari angka bersumber, nyatakan sebagai hitungan dari sumber asalnya, ' +
    'contoh: "Setara sekitar Rp69.000 per gram (hasil hitungan dari harga ' +
    'per ons [1])."; atau (3) bila tidak bisa ditelusur ke sumber mana ' +
    'pun, hapus angka/tanggal itu atau lunakkan jadi tanpa angka. ' +
    'Dilarang mengarang sumber, menambah angka baru, mengubah isi lain, ' +
    'atau menulis ulang bebas. Kembalikan jawaban utuh hasil perbaikan.'
  );
}

/**
 * QA jalur chat/stream/riset satu pintu di atas verifyOutput+finalize.
 * Perbedaan sadar dari orchestrator: jawaban chat pendek yang sah
 * ("Siap!") tidak diblokir output_too_short, dan reformat verbatim
 * hanya digerbang secret_leak (isi salinan memang milik pengguna,
 * placeholder/TODO di dalamnya bukan kegagalan QA).
 */
export function finalizeChatOutput(params: {
  output: string;
  intent?: string;
  templateSlug?: string | null;
  userPrompt?: string;
  citations?: VerifierCitation[];
  isReformatTask?: boolean;
}): FinalizedOutput & { qaNotes: string[] } {
  const annotatedOutput =
    params.intent === 'research'
      ? stripUnsupportedClaims(
          annotateUnsupportedClaims(params.output, params.citations).output,
          params.citations
        ).output
      : params.output;
  const result = verifyOutput({
    output: annotatedOutput,
    intent: params.intent,
    templateSlug: params.templateSlug,
    userPrompt: params.userPrompt,
    citations: params.citations,
  });
  const issues = params.isReformatTask
    ? result.issues.filter((issue) => issue.code === 'secret_leak')
    : result.issues.filter((issue) => issue.code !== 'output_too_short');
  const filtered: VerifierResult = {
    approved: !issues.some((issue) => issue.severity === 'error'),
    status: issues.some((issue) => issue.severity === 'error') ? 'rejected' : 'approved',
    // Catatan hanya dari isu yang tersisa sesudah filter: isu yang
    // difilter (mis. output_too_short pada jawaban pendek sah) tidak
    // boleh muncul sebagai catatan pada hasil approved.
    notes:
      issues.length > 0
        ? issues.map((issue) => issue.message)
        : ['Validasi keamanan & kelengkapan output lolos QA Reviewer.'],
    issues,
  };
  const finalized = finalizeVerifiedOutput(annotatedOutput, filtered);
  return { ...finalized, qaNotes: finalized.notes };
}

/**
 * Scrubber stream per-delta dengan holdback ekor pendek: delta tidak
 * diteruskan mentah, melainkan ditahan sebagian ekornya agar pola
 * secret/istilah internal yang terbelah antar-delta tidak terkirim utuh
 * ke klien. Bukan buffer penuh — teks mengalir begitu melewati ekor.
 *
 * Ekor ditahan minimal `holdbackChars`, dan diperpanjang dari awal pola
 * berisiko (prefix secret/env) yang belum tertutup whitespace, dengan
 * cap keras agar stream token raksasa tetap mengalir setelah di-scrub.
 */
const STREAM_RISKY_START_RE =
  /(ghp_|sk-|AIza|agent-itsmefsw|prompt_templates|OmniRoute|VITE_[A-Z0-9_]*|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_(?:API_KEY|API_TOKEN|ACCESS_TOKEN|SECRET|BASE_URL|ACCOUNT_ID)|\.env)/;
const STREAM_MAX_HELD_CHARS = 1024;

export function createStreamScrubber(
  scrub: (text: string) => string,
  holdbackChars = 128
): { push: (delta: string) => string; flush: () => string } {
  let held = '';
  const emitUpTo = (count: number): string => {
    if (count <= 0) return '';
    const chunk = held.slice(0, count);
    held = held.slice(count);
    return scrub(chunk);
  };
  return {
    push(delta: string): string {
      if (typeof delta !== 'string' || !delta) return '';
      held += delta;
      let emitCount = held.length - holdbackChars;
      if (emitCount <= 0) return '';
      const risky = held.search(STREAM_RISKY_START_RE);
      if (risky >= 0 && risky < emitCount) {
        // Pola berisiko belum tentu selesai: tahan dari awalnya sampai
        // tokennya tertutup (whitespace) atau cap keras tercapai, lalu
        // scrub akan meredaksi pola utuhnya.
        const tokenEnd = held.slice(risky).search(/\s/);
        if (tokenEnd < 0 && held.length <= STREAM_MAX_HELD_CHARS) {
          emitCount = risky;
        }
      }
      return emitUpTo(emitCount);
    },
    flush(): string {
      const rest = held;
      held = '';
      return rest ? scrub(rest) : '';
    },
  };
}
