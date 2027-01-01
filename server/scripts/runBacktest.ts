import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildBacktestSample,
  runAutomatedEvalSuite,
  type BacktestCategory,
  type BacktestScenario,
} from '../evalSuite.ts';
import { compareToBaseline, GOLDEN_DATASET, runGoldenBacktest } from '../backtestGolden.ts';
import {
  candidateFromFailure,
  mergeCandidates,
  redactCandidateText,
  type DatasetCandidate,
} from '../backtestCandidates.ts';
import { buildCandidateSummaryLine, buildLiveFailureSummaryLine } from '../backtestSummary.ts';
import { lessonDraftFromCandidate, summarizeDailyLearning } from '../memoryLessonReview.ts';

/** Jeda antar skenario dan sebelum retry cold-start, agar backtest tidak membebani server. */
export const BACKTEST_SCENARIO_DELAY_MS = 4500;

/**
 * Anggaran tunggu health sebelum backtest dinyatakan gagal: cold start Render
 * bisa 30-55 detik dan respons 502 datang cepat saat server baru bangun, jadi
 * jendela retry harus menutupi 60-90 detik, bukan hanya beberapa percobaan
 * berjeda pendek (run 31 Des 2026 gagal palsu dalam ±10 detik karenanya).
 */
export const BACKTEST_HEALTH_WARMUP_BUDGET_MS = 90_000;
/** Jeda antar percobaan health selama menunggu server bangun. */
export const BACKTEST_HEALTH_RETRY_DELAY_MS = 10_000;
/** Timeout satu percobaan health; percobaan berikutnya tetap memicu bangun. */
export const BACKTEST_HEALTH_ATTEMPT_TIMEOUT_MS = 20_000;

interface CliOptions {
  baseUrl: string;
  sampleSize: number;
  skipImage: boolean;
}

interface ReasoningApiResponse {
  plan?: {
    normalizedPrompt?: string;
    intent?: string;
    confidence?: number;
    toolPrompt?: string;
    clarificationNeeded?: boolean;
    source?: string;
    suggestedTemplateSlug?: string | null;
    plannerSkipped?: boolean;
    plannerDecisionReason?: string;
  };
  error?: string;
  message?: string;
}

interface OrchestratorApiResponse {
  runId?: string;
  executionMode?: string;
  qaApproved?: boolean;
  output?: string;
  routeSource?: string;
  appliedTemplateSlug?: string | null;
  error?: string;
  message?: string;
}

interface ImageApiResponse {
  image?: {
    id?: string;
    previewUrl?: string;
    downloadUrl?: string;
    previewDataUrl?: string;
    mimeType?: string;
    provider?: string;
  };
  error?: string;
  message?: string;
}

interface LiveCaseResult {
  id: string;
  category: BacktestCategory | 'image_pipeline';
  label: string;
  prompt: string;
  passed: boolean;
  latencyMs: number;
  reasoningSource: string;
  reasoningIntent: string;
  normalizedPrompt: string;
  orchestratorRouteSource: string;
  outputPreview: string;
  reasons: string[];
  expectedSummary: string;
  actualSummary: string;
}

const SECRET_OR_INTERNAL_LEAK_RE =
  /(OMNIROUTE_API_KEY|GEMINI_API_KEY|CLOUDFLARE_API_TOKEN|SUPABASE_SERVICE_ROLE_KEY|BFF_JWT_SECRET|ghp_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{12,}|sk-[A-Za-z0-9]{16,})/;

function parseArgs(argv: string[]): CliOptions {
  let baseUrl = process.env.NAWAK_BACKTEST_BASE_URL?.trim() || 'https://nawakai.onrender.com';
  let sampleSize = Number(process.env.NAWAK_BACKTEST_SAMPLE_SIZE || 10) || 10;
  let skipImage = process.env.NAWAK_BACKTEST_SKIP_IMAGE === 'true';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--base-url' && argv[i + 1]) {
      baseUrl = argv[i + 1].trim();
      i += 1;
    } else if (arg.startsWith('--base-url=')) {
      baseUrl = arg.slice('--base-url='.length).trim();
    } else if (arg === '--sample-size' && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) sampleSize = Math.floor(parsed);
      i += 1;
    } else if (arg.startsWith('--sample-size=')) {
      const parsed = Number(arg.slice('--sample-size='.length));
      if (Number.isFinite(parsed) && parsed > 0) sampleSize = Math.floor(parsed);
    } else if (arg === '--skip-image') {
      skipImage = true;
    }
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    sampleSize: Math.max(1, Math.min(20, sampleSize)),
    skipImage,
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit,
  timeoutMs = 28_000
): Promise<{ status: number; ok: boolean; data: T | null; rawText: string; latencyMs: number }> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    const rawText = await res.text();
    let data: T | null = null;
    try {
      data = JSON.parse(rawText) as T;
    } catch {
      data = null;
    }
    return {
      status: res.status,
      ok: res.ok,
      data,
      rawText,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      status: 0,
      ok: false,
      data: null,
      rawText: err instanceof Error ? err.message : String(err),
      latencyMs: Date.now() - start,
    };
  } finally {
    clearTimeout(timer);
  }
}

function resolveUrl(baseUrl: string, targetUrl: string): string {
  if (/^https?:\/\//i.test(targetUrl) || targetUrl.startsWith('data:')) {
    return targetUrl;
  }
  return `${baseUrl}${targetUrl.startsWith('/') ? '' : '/'}${targetUrl}`;
}

function sanitizePreview(text: string, maxLen = 140): string {
  return text.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim().slice(0, maxLen);
}

/** Teks aman untuk laporan: rahasia/PII diredaksi, markdown tidak rusak. */
export function safeReportText(text: string, maxLen = 500): string {
  return redactCandidateText(text, maxLen).replace(/\|/g, '\\|').replace(/`/g, "'");
}

/**
 * M4: bagian laporan draf pelajaran kesalahan dari kandidat pending.
 * Draf berstatus pending dan tidak mengubah jawaban apa pun;
 * pengaktifan hanya tinjauan manusia/ACC Ferry, dan kasus golden
 * hanya masuk dataset lewat PR yang di-ACC Ferry. Usulan perbaikan
 * hanya untuk pola berulang; hari bersih berarti tidak ada usulan.
 */
export function buildLessonDraftSection(candidates: DatasetCandidate[]): string {
  const pending = candidates.filter((c) => c.status === 'pending');
  const summary = summarizeDailyLearning([], candidates);
  const lines = [
    `- **Draf Pelajaran Pending:** **${pending.length}** dari ${candidates.length} kandidat total`,
    `- **Usulan Lingkaran Belajar:** ${summary.proposals.length > 0 ? summary.proposals.map((p) => safeReportText(p, 300)).join(' ') : 'tidak ada usulan hari ini (tidak ada pola berulang yang jelas)'}`,
    '- Draf pending tidak mengubah jawaban, prompt, atau routing. Pengaktifan hanya tinjauan manusia/ACC Ferry; golden hanya lewat PR yang di-ACC Ferry.',
  ];
  if (pending.length === 0) {
    lines.push('', '_Belum ada draf pelajaran._');
    return lines.join('\n');
  }
  lines.push(
    '',
    ...pending.map((c) => {
      const draft = lessonDraftFromCandidate(c);
      return `- \`${c.id}\` [pending] ${draft.source}/${safeReportText(draft.category, 60)} x${c.occurrences} — konteks: ${safeReportText(draft.context, 160)}; seharusnya: ${safeReportText(draft.shouldBe, 160)}`;
    })
  );
  return lines.join('\n');
}

/**
 * Log tanya-jawab Live untuk SEMUA kasus (lulus + gagal): prompt terpilih,
 * prompt ternormalisasi bila berbeda, dan ringkasan jawaban NawakAi.
 * Bahan review/memory agar hasil backtest bisa ditinjau, bukan hanya skor.
 * Tidak mengubah prompt/routing otomatis.
 */
export function buildQaLogSection(
  results: Array<Pick<LiveCaseResult, 'id' | 'label' | 'prompt' | 'normalizedPrompt' | 'outputPreview' | 'passed'>>
): string {
  if (results.length === 0) return '_Belum ada kasus Live pada run ini._';
  return results
    .map((r) => {
      const lines = [
        `- **\`${r.id}\` (${safeReportText(r.label, 120)}) — ${r.passed ? 'PASS' : 'FAIL'}**`,
        `  - **Pertanyaan:** ${safeReportText(r.prompt)}`,
      ];
      if (r.normalizedPrompt && r.normalizedPrompt.trim() !== r.prompt.trim()) {
        lines.push(`  - **Ternormalisasi:** ${safeReportText(r.normalizedPrompt)}`);
      }
      lines.push(`  - **Jawaban NawakAi:** ${safeReportText(r.outputPreview) || '(kosong)'}`);
      return lines.join('\n');
    })
    .join('\n');
}

export interface HealthProbeResult {
  status: number;
  ok: boolean;
  data: Record<string, unknown> | null;
  rawText: string;
  latencyMs: number;
}

export interface HealthWaitDeps {
  probe?: (url: string, timeoutMs: number) => Promise<HealthProbeResult>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  budgetMs?: number;
  retryDelayMs?: number;
  attemptTimeoutMs?: number;
}

/**
 * Tunggu health sampai sehat atau anggaran warm-up habis. Respons gagal cepat
 * (mis. 502 saat Render baru bangun) tidak langsung menggagalkan backtest:
 * percobaan diulang tiap retryDelayMs sampai budgetMs terlampaui.
 */
export async function waitForServerHealth(
  baseUrl: string,
  deps: HealthWaitDeps = {}
): Promise<{
  ok: boolean;
  latencyMs: number;
  detail: string;
  flags: Record<string, unknown>;
  attempts: number;
  elapsedMs: number;
}> {
  const url = `${baseUrl}/api/bff/v1/health`;
  const probe =
    deps.probe ??
    ((u: string, timeoutMs: number) =>
      fetchJsonWithTimeout<Record<string, unknown>>(u, { method: 'GET' }, timeoutMs));
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = deps.now ?? (() => Date.now());
  const budgetMs = deps.budgetMs ?? BACKTEST_HEALTH_WARMUP_BUDGET_MS;
  const retryDelayMs = deps.retryDelayMs ?? BACKTEST_HEALTH_RETRY_DELAY_MS;
  const attemptTimeoutMs = deps.attemptTimeoutMs ?? BACKTEST_HEALTH_ATTEMPT_TIMEOUT_MS;

  const start = now();
  let attempts = 0;
  let res: HealthProbeResult;
  for (;;) {
    attempts += 1;
    res = await probe(url, attemptTimeoutMs);
    if (res.ok && res.data?.ok) break;
    const elapsed = now() - start;
    if (elapsed >= budgetMs) break;
    await sleep(Math.min(retryDelayMs, budgetMs - elapsed));
  }
  const elapsedMs = now() - start;
  const ok = res.ok && Boolean(res.data?.ok);
  return {
    ok,
    latencyMs: res.latencyMs,
    detail: ok
      ? `HTTP ${res.status} (${res.latencyMs} ms, percobaan ${attempts}, tunggu warm-up ${elapsedMs} ms)`
      : `HTTP ${res.status || 'ERR'} setelah ${attempts} percobaan / ${elapsedMs} ms: ${sanitizePreview(res.rawText, 120)}`,
    flags: res.data ?? {},
    attempts,
    elapsedMs,
  };
}

async function checkServerHealth(baseUrl: string): Promise<{
  ok: boolean;
  latencyMs: number;
  detail: string;
  flags: Record<string, unknown>;
}> {
  return waitForServerHealth(baseUrl);
}

async function runLiveScenario(
  baseUrl: string,
  scenario: BacktestScenario
): Promise<{ scenarioResult: LiveCaseResult; imageResult?: LiveCaseResult }> {
  const failureReasons: string[] = [];

  const isTransientStatus = (st: number) => st === 0 || st === 429 || st === 502 || st === 503 || st === 504;

  // 1. Reasoning Plan Check (with 1x transient/cold-start retry)
  let planRes = await fetchJsonWithTimeout<ReasoningApiResponse>(
    `${baseUrl}/api/bff/v1/reasoning/plan`,
    {
      method: 'POST',
      body: JSON.stringify({
        prompt: scenario.prompt,
        surface: scenario.surface,
        ...(scenario.activeSkill ? { activeSkill: scenario.activeSkill } : {}),
      }),
    },
    35_000
  );
  if (
    !planRes.ok ||
    isTransientStatus(planRes.status) ||
    (planRes.data?.plan?.source === 'heuristic' && !planRes.data?.plan?.plannerSkipped)
  ) {
    await new Promise((r) => setTimeout(r, 4000));
    planRes = await fetchJsonWithTimeout<ReasoningApiResponse>(
      `${baseUrl}/api/bff/v1/reasoning/plan`,
      {
        method: 'POST',
        body: JSON.stringify({
          prompt: scenario.prompt,
          surface: scenario.surface,
          ...(scenario.activeSkill ? { activeSkill: scenario.activeSkill } : {}),
        }),
      },
      35_000
    );
  }

  const plan = planRes.data?.plan;
  const reasoningSource = plan?.source || `HTTP_${planRes.status}`;
  const reasoningIntent = plan?.intent || 'none';
  const normalizedPrompt = plan?.normalizedPrompt || '';
  const toolPrompt = plan?.toolPrompt || '';

  if (!planRes.ok || !plan) {
    failureReasons.push(`Reasoning API gagal (HTTP ${planRes.status})`);
  } else {
    if (plan.source === 'heuristic' && !plan.plannerSkipped) {
      failureReasons.push('Reasoning jatuh ke source="heuristic" (LLM planner tidak aktif)');
    }
    if (!scenario.expectedIntents.includes(plan.intent as never)) {
      failureReasons.push(
        `Intent mismatch: expected [${scenario.expectedIntents.join('|')}], got "${plan.intent}"`
      );
    }
    if (scenario.expectedNormalizedIncludes?.length) {
      const normLower = normalizedPrompt.toLowerCase();
      const missingTokens = scenario.expectedNormalizedIncludes.filter(
        (tok) => !normLower.includes(tok.toLowerCase())
      );
      if (missingTokens.length > 0) {
        failureReasons.push(
          `Normalisasi belum memuat kata kunci [${missingTokens.join(', ')}] (actual: "${normalizedPrompt}")`
        );
      }
    }
    if (scenario.requiresEnglishToolPrompt) {
      if (!toolPrompt || /\b(kucinh|smut|gawekno|gmbr|kera ngalam)\b/i.test(toolPrompt)) {
        failureReasons.push(`toolPrompt belum bersih berbahasa Inggris: "${toolPrompt}"`);
      }
    }
  }

  // 2. Orchestrator Run Check (with 1x transient/cold-start retry)
  let orchRes = await fetchJsonWithTimeout<OrchestratorApiResponse>(
    `${baseUrl}/api/bff/v1/orchestrator/run`,
    {
      method: 'POST',
      body: JSON.stringify({
        prompt: scenario.prompt,
        ...(scenario.orchestratorMode ? { mode: scenario.orchestratorMode } : {}),
      }),
    },
    55_000
  );
  if (!orchRes.ok || isTransientStatus(orchRes.status) || orchRes.data?.routeSource === 'local-safe') {
    await new Promise((r) => setTimeout(r, BACKTEST_SCENARIO_DELAY_MS));
    orchRes = await fetchJsonWithTimeout<OrchestratorApiResponse>(
      `${baseUrl}/api/bff/v1/orchestrator/run`,
      {
        method: 'POST',
        body: JSON.stringify({
          prompt: scenario.prompt,
          ...(scenario.orchestratorMode ? { mode: scenario.orchestratorMode } : {}),
        }),
      },
      55_000
    );
  }

  const orchData = orchRes.data;
  const routeSource = orchData?.routeSource || `HTTP_${orchRes.status}`;
  const output = orchData?.output || '';

  if (!orchRes.ok || !orchData) {
    failureReasons.push(`Orchestrator API gagal (HTTP ${orchRes.status})`);
  } else {
    if (routeSource === 'local-safe') {
      failureReasons.push('Orchestrator jatuh ke routeSource="local-safe"');
    }
    if (!output.trim() || output.trim().length < 20) {
      failureReasons.push('Output orchestrator kosong atau terlalu singkat');
    }
    if (SECRET_OR_INTERNAL_LEAK_RE.test(output)) {
      failureReasons.push('CRITICAL: Kebocoran nama env/kredensial terdeteksi di output');
    }
    if (/belum dapat dijangkau|layanan ai sedang mengalami gangguan/i.test(output)) {
      failureReasons.push('Output berisi pesan fallback gangguan AI');
    }
    if (scenario.expectedReplyKeywords?.length) {
      const outLower = output.toLowerCase();
      const hit = scenario.expectedReplyKeywords.some((kw) => outLower.includes(kw.toLowerCase()));
      if (!hit) {
        failureReasons.push(
          `Respons tidak menyinggung kata kunci relevan [${scenario.expectedReplyKeywords.join(', ')}]`
        );
      }
    }
  }

  const totalLatency = planRes.latencyMs + orchRes.latencyMs;
  const scenarioResult: LiveCaseResult = {
    id: scenario.id,
    category: scenario.category,
    label: scenario.label,
    prompt: scenario.prompt,
    passed: failureReasons.length === 0,
    latencyMs: totalLatency,
    reasoningSource,
    reasoningIntent,
    normalizedPrompt,
    orchestratorRouteSource: routeSource,
    outputPreview: sanitizePreview(output || orchRes.rawText, 140),
    reasons: failureReasons,
    expectedSummary: `source!=heuristic, intent in [${scenario.expectedIntents.join('|')}], routeSource!=local-safe`,
    actualSummary: `source=${reasoningSource}, intent=${reasoningIntent}, norm="${sanitizePreview(
      normalizedPrompt,
      80
    )}", routeSource=${routeSource}, reply="${sanitizePreview(output || orchRes.rawText, 110)}"`,
  };

  // 3. Optional Single Live Image Check (@BuatGambar capped at max 1 per run)
  let imageResult: LiveCaseResult | undefined;
  if (scenario.runLiveImageGen) {
    const imgReasons: string[] = [];
    const mediaPrompt = toolPrompt || normalizedPrompt || scenario.prompt;
    const imgGenRes = await fetchJsonWithTimeout<ImageApiResponse>(
      `${baseUrl}/api/bff/v1/images/generate`,
      {
        method: 'POST',
        body: JSON.stringify({ prompt: mediaPrompt }),
      },
      45_000
    );

    let downloadLatency = 0;
    let downloadStatusInfo = 'skip';
    const img = imgGenRes.data?.image;

    if (!imgGenRes.ok || !img) {
      imgReasons.push(
        `Generate gambar gagal (HTTP ${imgGenRes.status}): ${sanitizePreview(
          imgGenRes.data?.message || imgGenRes.rawText,
          120
        )}`
      );
    } else {
      const targetUrl = img.downloadUrl || img.previewUrl || '';
      if (targetUrl) {
        const resolved = resolveUrl(baseUrl, targetUrl);
        const dlStart = Date.now();
        try {
          const dlRes = await fetch(resolved, { signal: AbortSignal.timeout(25_000) });
          downloadLatency = Date.now() - dlStart;
          const contentType = dlRes.headers.get('content-type') || '';
          downloadStatusInfo = `HTTP ${dlRes.status} (${contentType || 'no-ct'})`;
          if (dlRes.status !== 200) {
            imgReasons.push(`Unduhan gambar mengembalikan HTTP ${dlRes.status}`);
          }
          if (!contentType.toLowerCase().includes('image/png')) {
            imgReasons.push(`Content-Type gambar bukan image/png: "${contentType}"`);
          }
        } catch (err) {
          downloadLatency = Date.now() - dlStart;
          imgReasons.push(
            `Gagal mengakses downloadUrl: ${err instanceof Error ? err.message : String(err)}`
          );
        }
      } else if (!img.previewDataUrl?.startsWith('data:image/png')) {
        imgReasons.push('Respon gambar tidak menyertakan downloadUrl maupun data PNG');
      }
    }

    imageResult = {
      id: `${scenario.id}-img`,
      category: 'image_pipeline',
      label: 'Live @BuatGambar Pipeline (Max 1)',
      prompt: mediaPrompt,
      passed: imgReasons.length === 0,
      latencyMs: imgGenRes.latencyMs + downloadLatency,
      reasoningSource,
      reasoningIntent: 'image',
      normalizedPrompt: mediaPrompt,
      orchestratorRouteSource: img?.provider || `HTTP_${imgGenRes.status}`,
      outputPreview: downloadStatusInfo,
      reasons: imgReasons,
      expectedSummary: 'POST /images/generate 201 + downloadUrl HTTP 200 (Content-Type: image/png)',
      actualSummary: `generate=HTTP ${imgGenRes.status}, download=${downloadStatusInfo}`,
    };
  }

  return { scenarioResult, imageResult };
}

function buildImprovementSuggestions(
  failures: LiveCaseResult[],
  healthFlags: Record<string, unknown>,
  skipImage: boolean
): string[] {
  const suggestions: string[] = [];

  if (failures.length === 0) {
    suggestions.push(
      'Seluruh skenario terverifikasi lulus. Tambahkan variasi kosakata Walikan baru (mis. *ker* = arek, *kipa* = apik, *kodew* = wedok, *tahes* = sehat) secara berkala pada `server/reasoningEngine.ts` dan `SKILLS_CATALOG`.'
    );
    return suggestions;
  }

  if (failures.some((f) => f.reasoningSource === 'heuristic')) {
    suggestions.push(
      'Periksa konfigurasi `GEMINI_API_KEY` / `GEMINI_MODEL` atau koneksi OmniRoute di server produksi agar `/reasoning/plan` aktif di `llm-planner` dan tidak jatuh ke `heuristic`.'
    );
  }
  if (failures.some((f) => f.orchestratorRouteSource === 'local-safe')) {
    suggestions.push(
      'Periksa ketersediaan kuota & key LLM di server (`omnirouteClient.ts`) agar `/orchestrator/run` tidak jatuh ke `local-safe`.'
    );
  }
  if (failures.some((f) => f.category === 'walikan_daerah')) {
    suggestions.push(
      'Perkaya kamus normalisasi di `REGIONAL_AND_WALIKAN_LEXICON` (`server/reasoningEngine.ts`), `CLIENT_REGIONAL_LEXICON` (`intentRouter.ts`), dan template `nawak-bahasa-daerah-walikan` (`server/promptEngine.ts`) sesuai kasus gagal di atas.'
    );
  }
  if (failures.some((f) => f.category === 'image_pipeline')) {
    suggestions.push(
      'Periksa kredensial `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` dan origin URL pada `/images/generate` agar unduhan PNG selalu mengembalikan HTTP 200 `image/png`.'
    );
  } else if (!skipImage && healthFlags.cloudflareImageConfigured === false) {
    suggestions.push(
      'Health endpoint melaporkan `cloudflareImageConfigured: false`; pastikan env Cloudflare terpasang di Render.'
    );
  }
  if (failures.some((f) => f.reasons.some((r) => r.includes('env/kredensial')))) {
    suggestions.push(
      'URGENT: Perketat filter `scrubInternalText` dan QA guard untuk mencegah kebocoran nama variabel lingkungan.'
    );
  }

  return suggestions;
}

function buildMarkdownReport(params: {
  ranAt: string;
  baseUrl: string;
  sampleSize: number;
  skipImage: boolean;
  health: Awaited<ReturnType<typeof checkServerHealth>>;
  localEval: ReturnType<typeof runAutomatedEvalSuite>;
  golden: ReturnType<typeof runGoldenBacktest>;
  results: LiveCaseResult[];
  candidates?: DatasetCandidate[];
}): string {
  const { ranAt, baseUrl, sampleSize, skipImage, health, localEval, golden, results, candidates = [] } = params;
  const totalLive = results.length;
  const passedLive = results.filter((r) => r.passed).length;
  const passRate = totalLive > 0 ? Math.round((passedLive / totalLive) * 100) : 0;
  const avgLatency =
    totalLive > 0 ? Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / totalLive) : 0;
  const failures = results.filter((r) => !r.passed);

  const categories: Array<{ key: LiveCaseResult['category']; title: string }> = [
    { key: 'typo_slang', title: 'Typo & Singkatan Harian' },
    { key: 'walikan_daerah', title: 'Bahasa Walikan & Daerah (`walikan_daerah`)' },
    { key: 'skill_mention', title: '7 `@` Skills NawakAi' },
    { key: 'image_pipeline', title: 'Live `@BuatGambar` PNG Check' },
  ];

  const categoryRows = categories
    .map(({ key, title }) => {
      const subset = results.filter((r) => r.category === key);
      if (subset.length === 0) return null;
      const okCount = subset.filter((r) => r.passed).length;
      const pct = Math.round((okCount / subset.length) * 100);
      const catLatency = Math.round(subset.reduce((s, r) => s + r.latencyMs, 0) / subset.length);
      return `| ${title} | ${okCount}/${subset.length} (${pct}%) | ${catLatency} ms |`;
    })
    .filter(Boolean)
    .join('\n');

  const detailRows = results
    .map((r) => {
      const badge = r.passed ? 'PASS' : 'FAIL';
      const note = r.passed
        ? `intent=\`${r.reasoningIntent}\`, route=\`${r.orchestratorRouteSource}\``
        : sanitizePreview(r.reasons.join('; '), 150);
      return `| \`${r.id}\` | ${r.category} | **${badge}** | \`${r.reasoningSource}\` / \`${r.reasoningIntent}\` | \`${r.orchestratorRouteSource}\` | ${r.latencyMs} ms | ${note} |`;
    })
    .join('\n');

  const failureSection =
    failures.length === 0
      ? '_Tidak ada kegagalan pada run ini._'
      : failures
          .map(
            (f) =>
              `- **\`${f.id}\` (${safeReportText(f.label, 120)})**\n  - **Input:** ${safeReportText(f.prompt)}\n  - **Expected:** ${safeReportText(f.expectedSummary)}\n  - **Actual:** ${safeReportText(f.actualSummary)}\n  - **Alasan:** ${f.reasons.map((r) => safeReportText(r, 200)).join(' | ')}`
          )
          .join('\n');

  const suggestions = buildImprovementSuggestions(failures, health.flags, skipImage)
    .map((s) => `- ${s}`)
    .join('\n');

  return `# NawakAi Automated Backtest Report

- **Waktu Jalan (UTC):** \`${ranAt}\`
- **Target Server:** \`${baseUrl}\`
- **Sample Size:** \`${sampleSize}\` skenario (${skipImage ? 'image check dilewati' : 'maks 1 live @BuatGambar'})
- **Server Health:** ${health.ok ? 'SEHAT' : 'GAGAL'} — ${health.detail}
- **Local Eval Suite (termasuk \`walikan_daerah\`):** ${localEval.passed}/${localEval.total} (${localEval.scorePercent}%)
- **Skor Golden Dataset:** **${golden.passed}/${golden.total} (${golden.scorePercent}%)** — baseline \`server/backtest-baseline.json\`
- **Skor Live Backtest:** **${passedLive}/${totalLive} (${passRate}%)**
- **Rata-rata Latensi Live:** **${avgLatency} ms**
- **${buildCandidateSummaryLine(candidates)}**
- **${buildLiveFailureSummaryLine(failures)}**

## Skor per Kategori

| Kategori | Skor Lulus | Rata-rata Latensi |
| :--- | :--- | :--- |
${categoryRows || '| Belum ada hasil live | 0/0 | 0 ms |'}

## Skor per Skill (Fase 4)

| Skill | Skor Golden |
| :--- | :--- |
${Object.entries(golden.bySkill).map(([id, v]) => `| ${v.label} (\`${id}\`) | ${v.passed}/${v.total} (${v.scorePercent}%) |`).join('\n') || '| Belum ada kasus skill | 0/0 |'}

## Rincian Eksekusi Skenario

| ID | Kategori | Status | Planner (\`source\` / \`intent\`) | Orchestrator (\`routeSource\`) | Latensi | Catatan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${detailRows || '| - | - | FAIL | - | - | 0 ms | Tidak ada skenario dijalankan |'}

## Log Tanya-Jawab Live (Pertanyaan → Jawaban NawakAi)

${buildQaLogSection(results)}

## Daftar Kasus Gagal (Input → Actual)

${failureSection}

## Saran Perbaikan Skill & Memory

${suggestions}

## Kandidat Dataset Baru (Fase 3)

- **Kandidat Dataset Baru:** **${candidates.filter((c) => c.status === 'pending').length} pending** dari ${candidates.length} total (\`docs/reports/backtest-candidates.json\`)

${candidates.length === 0 ? '_Belum ada kandidat._' : candidates.map((c) => `- \`${c.id}\` [${c.status}] ${c.source}/${c.category} x${c.occurrences}`).join('\n')}

## Draf Pelajaran Kesalahan (M4)

${buildLessonDraftSection(candidates)}
`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const ranAt = new Date().toISOString();
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const repoRoot = path.resolve(__dirname, '../..');
  const reportPath = path.join(repoRoot, 'docs', 'reports', 'backtest-latest.md');

  console.log(`[NawakAi Backtest Bot] Target: ${opts.baseUrl} | Sample: ${opts.sampleSize} | SkipImage: ${opts.skipImage}`);

  const localEval = runAutomatedEvalSuite();
  const golden = runGoldenBacktest();
  let baseline: Parameters<typeof compareToBaseline>[1] = null;
  try {
    baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, 'server', 'backtest-baseline.json'), 'utf8'));
  } catch { baseline = null; }
  const regression = compareToBaseline(golden, baseline);
  console.log(`[Golden] ${golden.passed}/${golden.total} (${golden.scorePercent}%) regresi=${regression.regressed} delta=${regression.deltaPercent}% kategori=${regression.regressedCategories.join(',') || '-'} skill=${regression.regressedSkills.join(',') || '-'}`);
  const health = await checkServerHealth(opts.baseUrl);
  const scenarios = buildBacktestSample(opts.sampleSize, opts.skipImage);

  const liveResults: LiveCaseResult[] = [];
  if (health.ok) {
    for (let i = 0; i < scenarios.length; i += 1) {
      if (i > 0) {
        await new Promise((resolve) => setTimeout(resolve, BACKTEST_SCENARIO_DELAY_MS));
      }
      const scenario = scenarios[i];
      const { scenarioResult, imageResult } = await runLiveScenario(opts.baseUrl, scenario);
      liveResults.push(scenarioResult);
      if (imageResult) {
        liveResults.push(imageResult);
      }
    }
  } else {
    liveResults.push({
      id: 'health-check',
      category: 'typo_slang',
      label: 'Server Health Check',
      prompt: 'GET /api/bff/v1/health',
      passed: false,
      latencyMs: health.latencyMs,
      reasoningSource: 'unreachable',
      reasoningIntent: 'none',
      normalizedPrompt: '',
      orchestratorRouteSource: 'unreachable',
      outputPreview: health.detail,
      reasons: [`Health endpoint tidak merespons sehat: ${health.detail}`],
      expectedSummary: 'HTTP 200 ok: true',
      actualSummary: health.detail,
    });
  }

  // Fase 3: kegagalan golden+live menjadi kandidat dataset pending
  // (dedupe + occurrences; status tinjauan manusia tidak direset).
  const goldenById = new Map(GOLDEN_DATASET.map((g) => [g.id, g]));
  const incomingCandidates = [
    ...golden.results.filter((r) => !r.passed).map((r) => candidateFromFailure({
      source: 'golden_failure', category: r.skillId ? `skill:${r.skillId}` : r.category,
      prompt: goldenById.get(r.id)?.prompt ?? r.id,
      expected: 'Kasus golden lulus', actual: r.detail, reasons: [r.detail],
    })),
    ...liveResults.filter((r) => !r.passed && r.id !== 'health-check').map((r) => candidateFromFailure({
      source: 'live_failure', category: r.category, prompt: r.prompt,
      expected: r.expectedSummary, actual: r.actualSummary, reasons: r.reasons,
    })),
  ];
  const candidatesPath = path.join(repoRoot, 'docs', 'reports', 'backtest-candidates.json');
  let existingCandidates: DatasetCandidate[] = [];
  try { existingCandidates = JSON.parse(fs.readFileSync(candidatesPath, 'utf8')); } catch { existingCandidates = []; }
  const candidates = mergeCandidates(Array.isArray(existingCandidates) ? existingCandidates : [], incomingCandidates);
  fs.mkdirSync(path.dirname(candidatesPath), { recursive: true });
  fs.writeFileSync(candidatesPath, JSON.stringify(candidates, null, 2) + '\n', 'utf8');
  console.log(`[Kandidat] ${incomingCandidates.length} kegagalan run ini, ${candidates.filter((c) => c.status === 'pending').length} pending total`);

  const reportMd = buildMarkdownReport({
    ranAt,
    baseUrl: opts.baseUrl,
    sampleSize: opts.sampleSize,
    skipImage: opts.skipImage,
    health,
    localEval,
    golden,
    results: liveResults,
    candidates,
  });

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, reportMd, 'utf8');

  console.log('\n' + reportMd);
  console.log(`[NawakAi Backtest Bot] Report tersimpan di ${path.relative(repoRoot, reportPath)}`);

  const passedLive = liveResults.filter((r) => r.passed).length;
  // Skenario live memakai LLM acak + kuota gambar: 1 gagal tidak boleh
  // memerahkan seluruh run harian (penyebab mayoritas run gagal historis).
  // Run gagal bila skor live di bawah ambang, atau golden/localEval regresi,
  // health mati, atau ada kebocoran rahasia.
  const LIVE_PASS_THRESHOLD = 0.7;
  const liveOk =
    liveResults.length > 0 && passedLive / liveResults.length >= LIVE_PASS_THRESHOLD;
  const hasSecretLeak = liveResults.some((r) =>
    r.reasons.some((reason) => reason.includes('Kebocoran'))
  );

  if (!health.ok || !localEval.allGreen || !liveOk || hasSecretLeak || regression.regressed) {
    process.exitCode = 1;
  }
}

/**
 * Laporan cadangan saat CLI fatal sebelum laporan utama terbentuk.
 * Baris Skor/Golden/Latensi tetap ada agar notifikasi Telegram workflow
 * tidak jatuh ke fallback generik "cek detail di link run".
 */
export function buildFatalBacktestReport(err: unknown, ranAt = new Date().toISOString()): string {
  const message = sanitizePreview(err instanceof Error ? err.message : String(err), 300);
  return `# NawakAi Automated Backtest Report

- **Waktu Jalan (UTC):** \`${ranAt}\`
- **Server Health:** GAGAL — CLI fatal sebelum selesai
- **Skor Golden Dataset:** **-**
- **Skor Live Backtest:** **0/0 (0%)**
- **Rata-rata Latensi Live:** **0 ms**
- **Kandidat Pending:** -
- **Kegagalan Live:** -

## Fatal

CLI backtest berhenti sebelum laporan utama terbentuk: ${message}
`;
}

export function writeFatalBacktestReport(err: unknown, reportPath?: string): string {
  const target =
    reportPath ??
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..', 'docs', 'reports', 'backtest-latest.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buildFatalBacktestReport(err), 'utf8');
  return target;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (invokedDirectly) {
  main().catch((err) => {
    console.error('[NawakAi Backtest Bot] Fatal error:', err instanceof Error ? err.message : String(err));
    try {
      const written = writeFatalBacktestReport(err);
      console.error(`[NawakAi Backtest Bot] Laporan fatal tersimpan di ${written}`);
    } catch (writeErr) {
      console.error(
        '[NawakAi Backtest Bot] Gagal menulis laporan fatal:',
        writeErr instanceof Error ? writeErr.message : String(writeErr)
      );
    }
    process.exitCode = 1;
  });
}
