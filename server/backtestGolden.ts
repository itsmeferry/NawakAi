// Dataset emas backtest harian (Fase 1) — offline, deterministik, tanpa kuota LLM.
// Dijalankan runBacktest.ts setiap hari (workflow backtest-bot.yml 08.00 WIB)
// dan dibandingkan ke baseline; skor turun = regresi dilaporkan, bukan diam.
import { heuristicPlan, type ReasoningIntent } from './reasoningEngine.ts';
import { detectModeLocally } from './orchestrator.ts';
import { verifyOutput } from './verifier.ts';

export type GoldenCategory = 'routing' | 'skill_mention' | 'berpikir' | 'voice_task' | 'jawaban';

export interface GoldenCase {
  id: string;
  category: GoldenCategory;
  prompt: string;
  activeSkill?: string;
  expectedIntent?: ReasoningIntent;
  expectedMode?: 'fast_agent' | 'thinking_agent' | 'agentic_full';
  /** Untuk kategori jawaban: output contoh yang harus lulus/ditolak verifier. */
  sampleOutput?: string;
  expectVerifierOk?: boolean;
}

export const GOLDEN_DATASET: GoldenCase[] = [
  // routing
  { id: 'g-rt-01', category: 'routing', prompt: 'Halo apa kabar', expectedIntent: 'chat', expectedMode: 'fast_agent' },
  { id: 'g-rt-02', category: 'routing', prompt: 'buatkan gambar kucing', expectedIntent: 'image' },
  { id: 'g-rt-03', category: 'routing', prompt: 'buatkan video kucing berlari', expectedIntent: 'video' },
  { id: 'g-rt-04', category: 'routing', prompt: 'riset tren baterai EV terbaru', expectedIntent: 'research', expectedMode: 'agentic_full' },
  { id: 'g-rt-05', category: 'routing', prompt: 'ringkas dokumen ini', expectedIntent: 'summarize' },
  { id: 'g-rt-06', category: 'routing', prompt: 'bangun aplikasi kasir', expectedIntent: 'studio', expectedMode: 'agentic_full' },
  { id: 'g-rt-07', category: 'routing', prompt: 'buatkan rencana belajar 7 hari', expectedIntent: 'task_plan' },
  { id: 'g-rt-08', category: 'routing', prompt: 'tulis esai tentang kopi', expectedIntent: 'canvas' },
  { id: 'g-rt-09', category: 'routing', prompt: 'ajari saya fotosintesis', expectedIntent: 'learning' },
  { id: 'g-rt-10', category: 'routing', prompt: 'buatkan PDF laporan ini', expectedIntent: 'pdf' },
  { id: 'g-rt-11', category: 'routing', prompt: 'berita terbaru hari ini', expectedIntent: 'research' },
  { id: 'g-rt-12', category: 'routing', prompt: 'hitung 12 kali 8', expectedIntent: 'chat', expectedMode: 'fast_agent' },
  // skill mention / activeSkill menang atas tebakan
  { id: 'g-sk-01', category: 'skill_mention', prompt: 'kucing di pantai saat senja', activeSkill: 'image', expectedIntent: 'image' },
  { id: 'g-sk-02', category: 'skill_mention', prompt: 'tren baterai EV', activeSkill: 'research', expectedIntent: 'research' },
  { id: 'g-sk-03', category: 'skill_mention', prompt: 'gawekno gambar kera ngalam', expectedIntent: 'image' },
  // berpikir
  { id: 'g-bp-01', category: 'berpikir', prompt: 'bandingkan kelebihan kekurangan sewa atau beli rumah mana lebih baik', expectedMode: 'thinking_agent' },
  { id: 'g-bp-02', category: 'berpikir', prompt: 'Halo apa kabar', expectedMode: 'fast_agent' },
  // voice task: transkrip ucapan harus dieksekusi sebagai tugas, bukan cuma chat
  { id: 'g-vc-01', category: 'voice_task', prompt: 'buatkan gambar kucing di pantai', expectedIntent: 'image' },
  { id: 'g-vc-02', category: 'voice_task', prompt: 'buatkan rencana belajar 7 hari', expectedIntent: 'task_plan' },
  { id: 'g-vc-03', category: 'voice_task', prompt: 'riset tren baterai EV terbaru', expectedIntent: 'research' },
  // jawaban: verifier menolak kosong/placeholder, menerima jawaban utuh
  { id: 'g-jw-01', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: 'Fotosintesis adalah proses tumbuhan mengubah cahaya, air, dan karbon dioksida menjadi glukosa dan oksigen.', expectVerifierOk: true },
  { id: 'g-jw-02', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: '', expectVerifierOk: false },
  { id: 'g-jw-03', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: 'TODO: isi jawaban di sini', expectVerifierOk: false },
];

export interface GoldenResult {
  id: string;
  category: GoldenCategory;
  passed: boolean;
  detail: string;
}

export interface GoldenReport {
  total: number;
  passed: number;
  scorePercent: number;
  byCategory: Record<string, { passed: number; total: number; scorePercent: number }>;
  results: GoldenResult[];
}

export function runGoldenBacktest(dataset: GoldenCase[] = GOLDEN_DATASET): GoldenReport {
  const results: GoldenResult[] = dataset.map((c) => {
    const checks: string[] = [];
    let passed = true;
    if (c.expectedIntent) {
      const plan = heuristicPlan({ prompt: c.prompt, activeSkill: c.activeSkill ?? null });
      const ok = plan.intent === c.expectedIntent;
      passed &&= ok;
      checks.push(`intent=${plan.intent}${ok ? '' : ` (harap ${c.expectedIntent})`}`);
    }
    if (c.expectedMode) {
      const mode = detectModeLocally(c.prompt).mode;
      const normalized = mode === 'nawak_clone_11_stage' ? 'agentic_full' : mode;
      const ok = normalized === c.expectedMode;
      passed &&= ok;
      checks.push(`mode=${normalized}${ok ? '' : ` (harap ${c.expectedMode})`}`);
    }
    if (c.sampleOutput !== undefined) {
      const ok = verifyOutput({ output: c.sampleOutput, intent: 'chat', executionMode: 'fast_agent' }).approved;
      const match = ok === c.expectVerifierOk;
      passed &&= match;
      checks.push(`verifierOk=${ok}${match ? '' : ` (harap ${c.expectVerifierOk})`}`);
    }
    return { id: c.id, category: c.category, passed, detail: checks.join(', ') };
  });

  const byCategory: GoldenReport['byCategory'] = {};
  for (const r of results) {
    const bucket = (byCategory[r.category] ??= { passed: 0, total: 0, scorePercent: 0 });
    bucket.total += 1;
    if (r.passed) bucket.passed += 1;
    bucket.scorePercent = Math.round((bucket.passed / bucket.total) * 100);
  }
  const passed = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed,
    scorePercent: results.length ? Math.round((passed / results.length) * 100) : 0,
    byCategory,
    results,
  };
}

export interface BaselineComparison {
  regressed: boolean;
  deltaPercent: number;
  regressedCategories: string[];
}

export function compareToBaseline(
  report: GoldenReport,
  baseline: { scorePercent: number; byCategory: Record<string, { scorePercent: number }> } | null
): BaselineComparison {
  if (!baseline) return { regressed: false, deltaPercent: 0, regressedCategories: [] };
  const regressedCategories = Object.entries(report.byCategory)
    .filter(([cat, v]) => baseline.byCategory[cat] && v.scorePercent < baseline.byCategory[cat].scorePercent)
    .map(([cat]) => cat);
  return {
    regressed: report.scorePercent < baseline.scorePercent || regressedCategories.length > 0,
    deltaPercent: report.scorePercent - baseline.scorePercent,
    regressedCategories,
  };
}
