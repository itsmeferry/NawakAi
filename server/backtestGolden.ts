// Dataset emas backtest harian (Fase 1) — offline, deterministik, tanpa kuota LLM.
// Dijalankan runBacktest.ts setiap hari (workflow backtest-bot.yml 08.00 WIB)
// dan dibandingkan ke baseline; skor turun = regresi dilaporkan, bukan diam.
import { heuristicPlan, type ReasoningIntent } from './reasoningEngine.ts';
import { detectModeLocally } from './orchestrator.ts';
import { verifyOutput } from './verifier.ts';
import { CURATED_SEED_TEMPLATES } from './promptEngine.ts';

export type GoldenCategory = 'routing' | 'skill_mention' | 'berpikir' | 'voice_task' | 'jawaban' | 'skill';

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
  /** Fase 4: permukaan skill yang diuji kasus ini (19 permukaan). */
  skillId?: string;
  skillLabel?: string;
  /** Slug template prompt skill; null = memang belum ada template. */
  expectedTemplateSlug?: string | null;
}


/**
 * Fase 4 — 19 permukaan skill yang di-backtest harian (offline, tanpa kuota):
 * 15 skill katalog (`web/src/data/skillRegistry.ts`) + 4 permukaan di luar
 * katalog (@Berpikir, Kanvas, Belajar Terpandu, @BuatVideo). Metadata di sini
 * cermin registry; test fase 4 menjaga keduanya tidak drift.
 * Tiap permukaan diuji 2 kasus: dispatch skill aktif (intent+template) dan
 * prompt natural tanpa skill aktif (routing harus mengenalinya sendiri).
 * Live berkuota (gambar/video/Studio penuh/suara) tetap rotasi/manual —
 * yang harian di sini routing + dispatch + integritas template.
 */
export interface SkillSurface {
  skillId: string;
  label: string;
  intent: ReasoningIntent;
  mode: 'fast_agent' | 'thinking_agent' | 'agentic_full' | 'nawak_clone_11_stage';
  templateSlug: string | null;
  dispatchPrompt: string;
  naturalPrompt: string;
  /** Mode yang diharapkan dari prompt natural (bila berbeda dari mode skill). */
  naturalMode?: 'fast_agent' | 'thinking_agent' | 'agentic_full';
}

export const SKILL_SURFACES: SkillSurface[] = [
  { skillId: 'skill-nawak-clone', label: 'Nawak Clone', intent: 'studio', mode: 'nawak_clone_11_stage', templateSlug: 'nawak-clone-11-aspek',
    dispatchPrompt: 'Bangun aplikasi kasir lengkap dengan backend dan dashboard', naturalPrompt: 'bangun aplikasi kasir lengkap dengan backend' },
  { skillId: 'skill-copywriter', label: 'Social & Brand Copywriter', intent: 'canvas', mode: 'fast_agent', templateSlug: 'nawak-tulis-caption',
    dispatchPrompt: 'Buatkan 3 variasi caption Instagram yang hangat untuk peluncuran produk baru', naturalPrompt: 'tulis caption instagram untuk peluncuran produk' },
  { skillId: 'skill-bahasa-daerah-walikan', label: 'Bahasa Daerah & Walikan', intent: 'chat', mode: 'fast_agent', templateSlug: 'nawak-bahasa-daerah-walikan',
    dispatchPrompt: 'Sam nawak, ayas pengen ngerti resep ipok kane khas Ngalam', naturalPrompt: 'gawekno gambar kera ngalam' },
  { skillId: 'skill-doc-writer', label: 'Structured Document Drafter', intent: 'canvas', mode: 'fast_agent', templateSlug: 'nawak-draf-dokumen',
    dispatchPrompt: 'Susun catatan rapat berikut menjadi memo keputusan 1 halaman', naturalPrompt: 'tulis dokumen memo keputusan rapat' },
  { skillId: 'skill-pdf-summary', label: 'PDF & File Summarizer', intent: 'pdf', mode: 'fast_agent', templateSlug: 'nawak-rangkum-cepat',
    dispatchPrompt: 'Ringkas PDF ini menjadi 5 poin tindakan untuk tim minggu ini', naturalPrompt: 'buatkan PDF laporan ini' },
  { skillId: 'skill-research', label: 'Topic & Market Explorer', intent: 'research', mode: 'agentic_full', templateSlug: 'nawak-cek-fakta',
    dispatchPrompt: 'Bandingkan arsitektur aplikasi offline-first vs cloud-first untuk produktivitas', naturalPrompt: 'riset tren baterai EV terbaru' },
  { skillId: 'skill-image-concept', label: 'Poster & Visual Concept', intent: 'image', mode: 'fast_agent', templateSlug: 'nawak-konsep-poster',
    dispatchPrompt: 'Buat konsep poster acara komunitas teknologi dengan nuansa minimalis modern', naturalPrompt: 'buatkan gambar poster acara komunitas teknologi' },
  { skillId: 'skill-task-planner', label: 'Daily Focus & Task Breakdown', intent: 'task_plan', mode: 'fast_agent', templateSlug: 'nawak-susun-todo',
    dispatchPrompt: 'Pecah rencana peluncuran MVP 2 minggu menjadi checklist harian', naturalPrompt: 'susun rencana tugas peluncuran MVP' },
  { skillId: 'skill-android-scaffold', label: 'Android Compose Scaffolder', intent: 'studio', mode: 'agentic_full', templateSlug: 'nawak-android-compose',
    dispatchPrompt: 'Buat aplikasi Android dengan login dan dashboard kebiasaan harian', naturalPrompt: 'buatkan aplikasi android dengan jetpack compose' },
  { skillId: 'skill-web-builder', label: 'Responsive Web Workspace', intent: 'studio', mode: 'agentic_full', templateSlug: 'nawak-buat-webapp',
    dispatchPrompt: 'Bangun website toko online kopi lokal dengan katalog dan keranjang', naturalPrompt: 'bangun website toko online kopi' },
  { skillId: 'skill-code-debug', label: 'Multi-File Bug Investigator', intent: 'studio', mode: 'agentic_full', templateSlug: 'nawak-audit-kode',
    dispatchPrompt: 'Perbaiki bug navigasi pada project multi-file ini', naturalPrompt: 'debug error navigasi di kode ini' },
  { skillId: 'skill-data-matrix', label: 'Table & KPI Structurer', intent: 'canvas', mode: 'fast_agent', templateSlug: 'nawak-tabel-kpi',
    dispatchPrompt: 'Bantu susun tabel perbandingan 3 paket langganan untuk halaman harga', naturalPrompt: 'buatkan tabel perbandingan paket langganan' },
  { skillId: 'skill-voice-command', label: 'Voice-to-Workflow Router', intent: 'chat', mode: 'fast_agent', templateSlug: 'nawak-perintah-suara',
    dispatchPrompt: 'Halo Nawak, buatkan ringkasan PDF dan siapkan drafnya', naturalPrompt: 'buatkan gambar kucing di pantai' },
  { skillId: 'skill-read-aloud', label: 'Accessible Audio Summary', intent: 'summarize', mode: 'fast_agent', templateSlug: 'nawak-ringkasan-audio',
    dispatchPrompt: 'Bacakan hasil ringkasan rapat pagi ini dengan tempo santai', naturalPrompt: 'ringkas rapat pagi ini lalu bacakan' },
  { skillId: 'skill-buat-prompt', label: 'Buat Prompt', intent: 'canvas', mode: 'fast_agent', templateSlug: 'nawak-buat-prompt',
    dispatchPrompt: '@BuatPrompt buatkan prompt untuk guru membuat kuis Bahasa Indonesia', naturalPrompt: 'buatkan prompt untuk membuat caption produk kopi' },
  { skillId: 'skill-karier-wawancara', label: 'Karier & Wawancara', intent: 'learning', mode: 'fast_agent', templateSlug: 'nawak-karier-wawancara',
    dispatchPrompt: '@Wawancara mulai latihan wawancara untuk posisi kasir', naturalPrompt: 'latihan wawancara untuk posisi kasir' },
  { skillId: 'mode-berpikir', label: '@Berpikir', intent: 'chat', mode: 'thinking_agent', templateSlug: null,
    dispatchPrompt: '@Berpikir bandingkan kelebihan kekurangan sewa atau beli rumah', naturalPrompt: 'bandingkan kelebihan kekurangan sewa atau beli rumah mana lebih baik', naturalMode: 'thinking_agent' },
  { skillId: 'kanvas', label: 'Kanvas', intent: 'canvas', mode: 'fast_agent', templateSlug: null,
    dispatchPrompt: 'Tulis esai tentang kopi di kanvas', naturalPrompt: 'tulis esai tentang kopi' },
  { skillId: 'belajar-terpandu', label: 'Belajar Terpandu', intent: 'learning', mode: 'fast_agent', templateSlug: 'nawak-belajar-bertahap',
    dispatchPrompt: 'Ajari saya fotosintesis langkah demi langkah', naturalPrompt: 'ajari saya fotosintesis' },
  { skillId: 'buat-video', label: '@BuatVideo', intent: 'video', mode: 'fast_agent', templateSlug: null,
    dispatchPrompt: '@BuatVideo kucing berlari di pantai', naturalPrompt: 'buatkan video kucing berlari' },
  // Tahap 4 prompts.chat: submode riset, bukan skill katalog ke-17.
  { skillId: 'submode-validasi-ide-bisnis', label: 'Validasi Ide Bisnis (submode riset)', intent: 'research', mode: 'agentic_full', templateSlug: 'nawak-validasi-ide-bisnis',
    dispatchPrompt: '@RisetWeb validasi ide bisnis kedai kopi dekat kampus', naturalPrompt: 'validasi ide bisnis kedai kopi dekat kampus' },
  // Tahap 5 prompts.chat: submode Studio/Web/Android, bukan skill katalog ke-17.
  { skillId: 'submode-audit-aksesibilitas', label: 'Audit Aksesibilitas (submode Studio)', intent: 'studio', mode: 'agentic_full', templateSlug: 'nawak-audit-aksesibilitas',
    dispatchPrompt: '@StudioBuilder audit aksesibilitas aplikasi Android ini', naturalPrompt: 'audit aksesibilitas website toko online ini' },
];

/**
 * Kasus golden per skill: dispatch (skill aktif menang + template terdaftar)
 * dan natural (routing mengenali tanpa skill aktif). Untuk @Berpikir yang
 * diuji modenya; untuk Bahasa Daerah/Walikan + Voice Router prompt natural
 * membuktikan normalisasi daerah / perintah suara dieksekusi sebagai tugas.
 */
export const SKILL_GOLDEN_CASES: GoldenCase[] = SKILL_SURFACES.flatMap((s) => {
  const base = { category: 'skill' as const, skillId: s.skillId, skillLabel: s.label };
  const dispatch: GoldenCase = s.skillId === 'mode-berpikir'
    ? { ...base, id: `g-skill-${s.skillId}-dispatch`, prompt: s.dispatchPrompt, expectedMode: 'thinking_agent', expectedTemplateSlug: s.templateSlug }
    : { ...base, id: `g-skill-${s.skillId}-dispatch`, prompt: s.dispatchPrompt, activeSkill: s.intent, expectedIntent: s.intent, expectedTemplateSlug: s.templateSlug };
  const naturalExpectedIntent: ReasoningIntent =
    s.skillId === 'skill-bahasa-daerah-walikan' ? 'image'
    : s.skillId === 'skill-voice-command' ? 'image'
    : s.intent;
  const natural: GoldenCase = {
    ...base,
    id: `g-skill-${s.skillId}-natural`,
    prompt: s.naturalPrompt,
    ...(s.skillId === 'mode-berpikir'
      ? { expectedMode: 'thinking_agent' as const }
      : { expectedIntent: naturalExpectedIntent }),
  };
  return [dispatch, natural];
});


/**
 * Fase 4 (eksplisit): kesepuluh @skill di popover composer
 * (`NAWAK_MENTION_SKILLS`) diuji satu-satu — termasuk Images
 * (@BuatGambar) dan Video (@BuatVideo) — bukan hanya lewat permukaan
 * katalog yang tumpang tindih. Kanvas + Belajar Terpandu ada di
 * SKILL_SURFACES (belum di popover @).
 */
export const MENTION_GOLDEN_CASES: GoldenCase[] = [
  { id: 'g-mention-berpikir', category: 'skill_mention', prompt: '@Berpikir bandingkan sewa atau beli rumah', expectedMode: 'thinking_agent' },
  { id: 'g-mention-risetweb', category: 'skill_mention', prompt: '@RisetWeb tren baterai EV', expectedIntent: 'research' },
  { id: 'g-mention-buatgambar', category: 'skill_mention', prompt: '@BuatGambar kucing di pantai', expectedIntent: 'image' },
  { id: 'g-mention-buatvideo', category: 'skill_mention', prompt: '@BuatVideo kucing berlari', expectedIntent: 'video' },
  { id: 'g-mention-buatpdf', category: 'skill_mention', prompt: '@BuatPDF laporan rapat', expectedIntent: 'pdf' },
  { id: 'g-mention-ringkasdokumen', category: 'skill_mention', prompt: '@RingkasDokumen teks panjang ini', expectedIntent: 'summarize' },
  { id: 'g-mention-studiobuilder', category: 'skill_mention', prompt: '@StudioBuilder aplikasi kasir', expectedIntent: 'studio' },
  { id: 'g-mention-rencanatugas', category: 'skill_mention', prompt: '@RencanaTugas peluncuran MVP', expectedIntent: 'task_plan' },
  { id: 'g-mention-buatprompt', category: 'skill_mention', prompt: '@BuatPrompt untuk ai studio pembuatan video hyper realistis spiderman', expectedIntent: 'canvas' },
  { id: 'g-mention-wawancara', category: 'skill_mention', prompt: '@Wawancara latihan interview posisi kasir', expectedIntent: 'learning' },
];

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
  // Voice eksplisit: perintah suara Video/dokumen/Studio juga dieksekusi
  { id: 'g-vc-04', category: 'voice_task', prompt: 'buatkan video kucing berlari di pantai', expectedIntent: 'video' },
  { id: 'g-vc-05', category: 'voice_task', prompt: 'ringkas dokumen rapat ini untuk saya', expectedIntent: 'summarize' },
  { id: 'g-vc-06', category: 'voice_task', prompt: 'buatkan PDF dari catatan ini', expectedIntent: 'pdf' },
  { id: 'g-vc-07', category: 'voice_task', prompt: 'bangun aplikasi kasir untuk toko saya', expectedIntent: 'studio' },
  // jawaban: verifier menolak kosong/placeholder, menerima jawaban utuh
  { id: 'g-jw-01', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: 'Fotosintesis adalah proses tumbuhan mengubah cahaya, air, dan karbon dioksida menjadi glukosa dan oksigen.', expectVerifierOk: true },
  { id: 'g-jw-02', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: '', expectVerifierOk: false },
  { id: 'g-jw-03', category: 'jawaban', prompt: 'jelaskan fotosintesis', sampleOutput: 'TODO: isi jawaban di sini', expectVerifierOk: false },
  // skill: 21 permukaan x 2 kasus (dispatch + natural), Fase 4 + tahap 4
  ...SKILL_GOLDEN_CASES,
  ...MENTION_GOLDEN_CASES,
];

export interface GoldenResult {
  id: string;
  category: GoldenCategory;
  passed: boolean;
  detail: string;
  skillId?: string;
  skillLabel?: string;
}

export interface GoldenReport {
  total: number;
  passed: number;
  scorePercent: number;
  byCategory: Record<string, { passed: number; total: number; scorePercent: number }>;
  /** Skor per permukaan skill (Fase 4); kunci = skillId. */
  bySkill: Record<string, { label: string; passed: number; total: number; scorePercent: number }>;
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
    if (c.expectedTemplateSlug !== undefined) {
      const ok = c.expectedTemplateSlug === null
        || CURATED_SEED_TEMPLATES.some((t) => t.slug === c.expectedTemplateSlug);
      passed &&= ok;
      checks.push(`template=${c.expectedTemplateSlug ?? '-'}${ok ? '' : ' (tidak terdaftar)'}`);
    }
    return { id: c.id, category: c.category, passed, detail: checks.join(', '), skillId: c.skillId, skillLabel: c.skillLabel };
  });

  const byCategory: GoldenReport['byCategory'] = {};
  for (const r of results) {
    const bucket = (byCategory[r.category] ??= { passed: 0, total: 0, scorePercent: 0 });
    bucket.total += 1;
    if (r.passed) bucket.passed += 1;
    bucket.scorePercent = Math.round((bucket.passed / bucket.total) * 100);
  }
  const bySkill: GoldenReport['bySkill'] = {};
  for (const r of results) {
    if (!r.skillId) continue;
    const bucket = (bySkill[r.skillId] ??= { label: r.skillLabel ?? r.skillId, passed: 0, total: 0, scorePercent: 0 });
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
    bySkill,
    results,
  };
}

export interface BaselineComparison {
  regressed: boolean;
  deltaPercent: number;
  regressedCategories: string[];
  regressedSkills: string[];
}

export function compareToBaseline(
  report: GoldenReport,
  baseline: {
    scorePercent: number;
    byCategory: Record<string, { scorePercent: number }>;
    bySkill?: Record<string, { scorePercent: number }>;
  } | null
): BaselineComparison {
  if (!baseline) return { regressed: false, deltaPercent: 0, regressedCategories: [], regressedSkills: [] };
  const regressedCategories = Object.entries(report.byCategory)
    .filter(([cat, v]) => baseline.byCategory[cat] && v.scorePercent < baseline.byCategory[cat].scorePercent)
    .map(([cat]) => cat);
  const regressedSkills = Object.entries(report.bySkill ?? {})
    .filter(([id, v]) => baseline.bySkill?.[id] && v.scorePercent < baseline.bySkill[id].scorePercent)
    .map(([id]) => id);
  return {
    regressed: report.scorePercent < baseline.scorePercent || regressedCategories.length > 0 || regressedSkills.length > 0,
    deltaPercent: report.scorePercent - baseline.scorePercent,
    regressedCategories,
    regressedSkills,
  };
}
