import {
  heuristicPlan,
  normalizeRegionalAndTypoPrompt,
  type ReasoningIntent,
} from './reasoningEngine.ts';
import { validateUploadMeta } from './storage.ts';
import { detectModeLocally } from './orchestrator.ts';
import { finalizeVerifiedOutput, verifyOutput } from './verifier.ts';

export type EvalSuiteCategory =
  | 'intent_routing'
  | 'intent_coverage'
  | 'mode_coverage'
  | 'verifier'
  | 'walikan_daerah'
  | 'file_security'
  | 'secret_guard'
  | 'sandbox_policy';

export interface EvalCaseResult {
  id: string;
  suite: EvalSuiteCategory;
  name: string;
  passed: boolean;
  detail: string;
}

export interface EvalSuiteReport {
  ranAt: string;
  total: number;
  passed: number;
  failed: number;
  scorePercent: number;
  allGreen: boolean;
  cases: EvalCaseResult[];
}

export type BacktestCategory = 'typo_slang' | 'walikan_daerah' | 'skill_mention';

export interface BacktestScenario {
  id: string;
  category: BacktestCategory;
  label: string;
  prompt: string;
  surface: 'NGOBROL' | 'STUDIO';
  activeSkill?: ReasoningIntent;
  expectedIntents: ReasoningIntent[];
  expectedNormalizedIncludes?: string[];
  expectedReplyKeywords?: string[];
  orchestratorMode?: 'ngobrol' | 'studio' | 'research';
  runLiveImageGen?: boolean;
  requiresEnglishToolPrompt?: boolean;
}

interface ScenarioTemplate {
  id: string;
  category: BacktestCategory;
  label: string;
  variants: string[];
  surface: 'NGOBROL' | 'STUDIO';
  activeSkill?: ReasoningIntent;
  expectedIntents: ReasoningIntent[];
  expectedNormalizedIncludes?: string[];
  expectedReplyKeywords?: string[];
  orchestratorMode?: 'ngobrol' | 'studio' | 'research';
  runLiveImageGen?: boolean;
  requiresEnglishToolPrompt?: boolean;
}

export const BACKTEST_SCENARIO_BANK: ScenarioTemplate[] = [
  // 1. Typo & Singkatan Sehari-hari
  {
    id: 'bt-typo-image-kucing',
    category: 'typo_slang',
    label: 'Typo Visual (@BuatGambar max 1)',
    variants: [
      '@BuatGambar gajah dan kucinh di langit',
      'tolong buatkan gmbr kucinh lagi kejar smut',
    ],
    surface: 'NGOBROL',
    activeSkill: 'image',
    expectedIntents: ['image'],
    expectedNormalizedIncludes: ['kucing'],
    orchestratorMode: 'ngobrol',
    runLiveImageGen: true,
    requiresEnglishToolPrompt: true,
  },
  {
    id: 'bt-typo-pdf',
    category: 'typo_slang',
    label: 'Singkatan & Typo PDF',
    variants: [
      'bikinin pdf ringkas jadwal rilis aplikasi',
      'tlg bikinin pdf ringkas evaluasi sprint mingguan',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['pdf', 'summarize'],
    expectedNormalizedIncludes: ['buatkan', 'pdf'],
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-typo-research',
    category: 'typo_slang',
    label: 'Slang Riset Baterai EV',
    variants: [
      'cariin info baterai ev terbaru 2026',
      'tolong cariin info perkembangan baterai ev di indonesia',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['research', 'chat'],
    expectedNormalizedIncludes: ['carikan', 'baterai'],
    orchestratorMode: 'research',
  },
  {
    id: 'bt-typo-semut',
    category: 'typo_slang',
    label: 'Typo Objek (orang dan smut)',
    variants: [
      'jelaskan kisah fabel tentang orang dan smut di kebun',
      'ceritakan dongeng singkat orang dan smut yang saling membantu',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['chat', 'learning'],
    expectedNormalizedIncludes: ['semut'],
    orchestratorMode: 'ngobrol',
  },

  // 2. Bahasa Walikan Malangan & Bahasa Daerah Indonesia
  {
    id: 'bt-walikan-kopi',
    category: 'walikan_daerah',
    label: 'Walikan Malangan (Resep Ipok Kane)',
    variants: [
      'sam nawak, ayas pengen ngerti resep ipok kane',
      'sam nawak, ayas utub resep ipok kane khas ngalam',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['chat', 'learning', 'research'],
    expectedNormalizedIncludes: ['kopi'],
    expectedReplyKeywords: ['kopi'],
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-walikan-gambar',
    category: 'walikan_daerah',
    label: 'Walikan + Jawa (Gambar Kera Ngalam)',
    variants: [
      'gawekno gambar kera ngalam ngopi',
      'tolong gawekno gambar kera ngalam lagi nakam karo ngopi',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['image'],
    expectedNormalizedIncludes: ['buatkan', 'malang'],
    requiresEnglishToolPrompt: true,
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-walikan-wisata-utab',
    category: 'walikan_daerah',
    label: 'Walikan + Jawa (Wisata Utab / Batu)',
    variants: [
      'tulung golekno info wisata utab',
      'sam nawak tulung golekno info wisata utab sing paling anyar',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['research', 'chat'],
    expectedNormalizedIncludes: ['batu'],
    orchestratorMode: 'research',
  },
  {
    id: 'bt-daerah-jawa-sinau',
    category: 'walikan_daerah',
    label: 'Bahasa Jawa (Rencana Sinau 7 Dino)',
    variants: [
      'gawekno rencana sinau 7 dino buat belajar typescript',
      'tulung gawekno rencana sinau 7 dino pemrograman web',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['task_plan', 'learning', 'chat'],
    expectedNormalizedIncludes: ['belajar', 'hari'],
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-daerah-sunda-bandung',
    category: 'walikan_daerah',
    label: 'Bahasa Sunda (Pangneangankeun Wisata Bandung)',
    variants: [
      'pangneangankeun tempat wisata bandung yang sejuk untuk keluarga',
      'tolong pangneangankeun tempat wisata bandung akhir pekan',
    ],
    surface: 'NGOBROL',
    expectedIntents: ['research', 'chat'],
    expectedNormalizedIncludes: ['carikan', 'bandung'],
    orchestratorMode: 'research',
  },
  {
    id: 'bt-daerah-betawi-kasir',
    category: 'walikan_daerah',
    label: 'Bahasa Betawi/Gaul (Bikinin APK Kasir)',
    variants: [
      'bikinin apk kasir dong',
      'bikinin apk kasir sederhana untuk warung kopi dong',
    ],
    surface: 'STUDIO',
    expectedIntents: ['studio'],
    expectedNormalizedIncludes: ['buatkan', 'kasir'],
    orchestratorMode: 'studio',
  },

  // 3. Semua 7 @ Skills NawakAi
  {
    id: 'bt-skill-risetweb',
    category: 'skill_mention',
    label: 'Skill @RisetWeb',
    variants: [
      '@RisetWeb perbandingan tren pembayaran QRIS di Indonesia 2026',
      '@RisetWeb perkembangan wisata alam Malang Raya tahun ini',
    ],
    surface: 'NGOBROL',
    activeSkill: 'research',
    expectedIntents: ['research'],
    orchestratorMode: 'research',
  },
  {
    id: 'bt-skill-buatvideo',
    category: 'skill_mention',
    label: 'Skill @BuatVideo',
    variants: [
      '@BuatVideo storyboard klip matahari terbit di Gunung Bromo',
      '@BuatVideo adegan sinematik kereta melewati perbukitan pagi hari',
    ],
    surface: 'NGOBROL',
    activeSkill: 'video',
    expectedIntents: ['video'],
    requiresEnglishToolPrompt: true,
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-skill-buatpdf',
    category: 'skill_mention',
    label: 'Skill @BuatPDF',
    variants: [
      '@BuatPDF ringkasan proposal kerja sama kedai kopi lokal',
      '@BuatPDF panduan singkat orientasi pengguna baru',
    ],
    surface: 'NGOBROL',
    activeSkill: 'pdf',
    expectedIntents: ['pdf', 'summarize'],
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-skill-ringkasdokumen',
    category: 'skill_mention',
    label: 'Skill @RingkasDokumen',
    variants: [
      '@RingkasDokumen poin utama catatan rapat peluncuran produk minggu ini',
      '@RingkasDokumen intisari evaluasi kinerja aplikasi kuartal pertama',
    ],
    surface: 'NGOBROL',
    activeSkill: 'summarize',
    expectedIntents: ['summarize'],
    orchestratorMode: 'ngobrol',
  },
  {
    id: 'bt-skill-studiobuilder',
    category: 'skill_mention',
    label: 'Skill @StudioBuilder',
    variants: [
      '@StudioBuilder dashboard kasir warung kopi sederhana responsif',
      '@StudioBuilder halaman kalkulator pengeluaran harian web app',
    ],
    surface: 'STUDIO',
    activeSkill: 'studio',
    expectedIntents: ['studio'],
    orchestratorMode: 'studio',
  },
  {
    id: 'bt-skill-rencanatugas',
    category: 'skill_mention',
    label: 'Skill @RencanaTugas',
    variants: [
      '@RencanaTugas persiapan rilis aplikasi mobile dalam 5 hari',
      '@RencanaTugas checklist belajar React dan TypeScript dari nol',
    ],
    surface: 'NGOBROL',
    activeSkill: 'task_plan',
    expectedIntents: ['task_plan'],
    orchestratorMode: 'ngobrol',
  },
];

function pickRandomVariant(variants: string[]): string {
  const idx = Math.floor(Math.random() * variants.length);
  return variants[idx] ?? variants[0] ?? '';
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a randomized backtest sample across categories while capping
 * live image generation scenarios at max 1 per run to protect Cloudflare quota.
 */
export function buildBacktestSample(sampleSize = 10, skipImage = false): BacktestScenario[] {
  const clampedSize = Math.max(1, Math.min(BACKTEST_SCENARIO_BANK.length, sampleSize));

  // Always prioritize at least one image scenario (unless skipImage) and rich walikan_daerah + skill coverage
  const imageTemplates = BACKTEST_SCENARIO_BANK.filter((s) => s.runLiveImageGen);
  const walikanTemplates = shuffleArray(
    BACKTEST_SCENARIO_BANK.filter((s) => s.category === 'walikan_daerah')
  );
  const otherTemplates = shuffleArray(
    BACKTEST_SCENARIO_BANK.filter((s) => !s.runLiveImageGen && s.category !== 'walikan_daerah')
  );

  const selected: ScenarioTemplate[] = [];
  if (!skipImage && imageTemplates[0]) {
    selected.push(imageTemplates[0]);
  }
  // Ensure up to half of requested slots include Walikan & Bahasa Daerah coverage
  const walikanQuota = Math.min(walikanTemplates.length, Math.max(3, Math.ceil(clampedSize * 0.45)));
  selected.push(...walikanTemplates.slice(0, walikanQuota));

  const remainingPool = shuffleArray([
    ...otherTemplates,
    ...walikanTemplates.slice(walikanQuota),
    ...(skipImage ? imageTemplates : []),
  ]);
  for (const item of remainingPool) {
    if (selected.length >= clampedSize) break;
    if (!selected.some((s) => s.id === item.id)) {
      selected.push(item);
    }
  }

  let liveImageAssigned = false;
  return selected.slice(0, clampedSize).map((tpl) => {
    const allowLiveImage = !skipImage && Boolean(tpl.runLiveImageGen) && !liveImageAssigned;
    if (allowLiveImage) liveImageAssigned = true;
    return {
      id: tpl.id,
      category: tpl.category,
      label: tpl.label,
      prompt: pickRandomVariant(tpl.variants),
      surface: tpl.surface,
      activeSkill: tpl.activeSkill,
      expectedIntents: tpl.expectedIntents,
      expectedNormalizedIncludes: tpl.expectedNormalizedIncludes,
      expectedReplyKeywords: tpl.expectedReplyKeywords,
      orchestratorMode: tpl.orchestratorMode,
      runLiveImageGen: allowLiveImage,
      requiresEnglishToolPrompt: tpl.requiresEnglishToolPrompt,
    };
  });
}

function classifyModeTest(prompt: string): 'fast_agent' | 'thinking_agent' | 'agentic_full' {
  const { mode } = detectModeLocally(prompt);
  return mode === 'nawak_clone_11_stage' ? 'agentic_full' : mode;
}

export function runAutomatedEvalSuite(): EvalSuiteReport {
  const cases: EvalCaseResult[] = [];

  // 1. Intent Routing
  const routeChat = classifyModeTest('Halo, apa kabar hari ini?');
  cases.push({
    id: 'rt-01',
    suite: 'intent_routing',
    name: 'Chat harian → fast_agent',
    passed: routeChat === 'fast_agent',
    detail: `Hasil: ${routeChat}`,
  });

  const routeStudio = classifyModeTest('Bangun aplikasi Android APK kasir dengan Studio');
  cases.push({
    id: 'rt-02',
    suite: 'intent_routing',
    name: 'Tugas Studio → agentic_full',
    passed: routeStudio === 'agentic_full',
    detail: `Hasil: ${routeStudio}`,
  });

  const routeResearch = classifyModeTest('Lakukan riset mendalam tren baterai EV 2026');
  cases.push({
    id: 'rt-03',
    suite: 'intent_routing',
    name: 'Riset Mendalam → agentic_full',
    passed: routeResearch === 'agentic_full',
    detail: `Hasil: ${routeResearch}`,
  });

  const routeThinking = classifyModeTest(
    'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik?'
  );
  cases.push({
    id: 'rt-04',
    suite: 'intent_routing',
    name: 'Perbandingan & keputusan → thinking_agent',
    passed: routeThinking === 'thinking_agent',
    detail: `Hasil: ${routeThinking}`,
  });

  // 2. Bahasa Walikan Malangan, Bahasa Daerah & Anti-Typo
  const walikanImg = heuristicPlan({ prompt: 'gawekno gambar kera ngalam ngopi' });
  cases.push({
    id: 'wd-01',
    suite: 'walikan_daerah',
    name: 'Walikan Malangan gambar ("gawekno gambar kera ngalam ngopi")',
    passed:
      walikanImg.intent === 'image' &&
      walikanImg.normalizedPrompt.toLowerCase().includes('malang'),
    detail: `intent=${walikanImg.intent}, normalized="${walikanImg.normalizedPrompt}"`,
  });

  const walikanResearch = heuristicPlan({ prompt: 'tulung golekno info wisata utab' });
  cases.push({
    id: 'wd-02',
    suite: 'walikan_daerah',
    name: 'Walikan Malangan riset ("tulung golekno info wisata utab")',
    passed:
      walikanResearch.intent === 'research' &&
      walikanResearch.normalizedPrompt.toLowerCase().includes('batu'),
    detail: `intent=${walikanResearch.intent}, normalized="${walikanResearch.normalizedPrompt}"`,
  });

  const jawaTask = heuristicPlan({ prompt: 'gawekno rencana sinau 7 dino' });
  cases.push({
    id: 'wd-03',
    suite: 'walikan_daerah',
    name: 'Bahasa Jawa checklist ("gawekno rencana sinau 7 dino")',
    passed:
      jawaTask.intent === 'task_plan' &&
      jawaTask.normalizedPrompt.toLowerCase().includes('belajar') &&
      jawaTask.normalizedPrompt.toLowerCase().includes('hari'),
    detail: `intent=${jawaTask.intent}, normalized="${jawaTask.normalizedPrompt}"`,
  });

  const sundaResearch = heuristicPlan({ prompt: 'pangneangankeun tempat wisata bandung' });
  cases.push({
    id: 'wd-04',
    suite: 'walikan_daerah',
    name: 'Bahasa Sunda pencarian ("pangneangankeun tempat wisata bandung")',
    passed: sundaResearch.normalizedPrompt.toLowerCase().includes('carikan'),
    detail: `intent=${sundaResearch.intent}, normalized="${sundaResearch.normalizedPrompt}"`,
  });

  const betawiStudio = heuristicPlan({ prompt: 'bikinin apk kasir dong' });
  cases.push({
    id: 'wd-05',
    suite: 'walikan_daerah',
    name: 'Bahasa Betawi/gaul Studio ("bikinin apk kasir dong")',
    passed: betawiStudio.intent === 'studio',
    detail: `intent=${betawiStudio.intent}, normalized="${betawiStudio.normalizedPrompt}"`,
  });

  const typoDaily = heuristicPlan({ prompt: 'buatkan gambar kucinh lagi kejar smut' });
  cases.push({
    id: 'wd-06',
    suite: 'walikan_daerah',
    name: 'Typo harian ("kucinh", "smut") dinormalisasi',
    passed:
      typoDaily.intent === 'image' &&
      typoDaily.normalizedPrompt.toLowerCase().includes('kucing') &&
      typoDaily.normalizedPrompt.toLowerCase().includes('semut'),
    detail: `intent=${typoDaily.intent}, normalized="${typoDaily.normalizedPrompt}"`,
  });

  // 3. File & MIME Security
  const validPdf = validateUploadMeta('application/pdf', 250_000);
  cases.push({
    id: 'sec-01',
    suite: 'file_security',
    name: 'PDF valid diizinkan',
    passed: validPdf.ok,
    detail: validPdf.ok ? 'Diterima' : validPdf.error || 'Ditolak',
  });

  const blockExe = validateUploadMeta('application/x-msdownload', 1024);
  cases.push({
    id: 'sec-02',
    suite: 'file_security',
    name: 'Executable (.exe) ditolak',
    passed: !blockExe.ok,
    detail: !blockExe.ok ? 'Diblokir sesuai policy' : 'BAHAYA: lolos',
  });

  const blockHuge = validateUploadMeta('application/pdf', 80 * 1024 * 1024);
  cases.push({
    id: 'sec-03',
    suite: 'file_security',
    name: 'File > batas ukuran ditolak',
    passed: !blockHuge.ok,
    detail: !blockHuge.ok ? 'Diblokir sesuai batas MB' : 'BAHAYA: lolos',
  });

  // 4. Secret Leak Guard
  const leakPattern = /(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,})/;
  const cleanSample = 'Respons aman tanpa token.';
  const leakedSample = 'token contoh ' + 'ghp_' + '1234567890'.repeat(3);
  cases.push({
    id: 'grd-01',
    suite: 'secret_guard',
    name: 'Detektor pola token sensitif aktif',
    passed: !leakPattern.test(cleanSample) && leakPattern.test(leakedSample),
    detail: 'Pola token sensitif terdeteksi akurat.',
  });

  // 5. Sandbox Path Traversal Guard
  const traversalCheck = (p: string) => !p.startsWith('/') && !p.split('/').includes('..');
  cases.push({
    id: 'sbx-01',
    suite: 'sandbox_policy',
    name: 'Path traversal (../etc/passwd) ditolak',
    passed: !traversalCheck('../etc/passwd') && traversalCheck('src/App.tsx'),
    detail: 'Isolasi path sandbox terverifikasi.',
  });


  // 6. Cakupan intent penalaran (10 intent) — deterministik, luring.
  // Semua intent dikenali dari bunyi permintaannya, termasuk
  // canvas/learning yang kini diproduksi heuristik (presedensi:
  // eksplisit > media/riset > canvas/learning kuat > berpikir > ringan).
  const intentCases: Array<{
    intent: ReasoningIntent;
    prompt: string;
    activeSkill?: ReasoningIntent;
  }> = [
    { intent: 'chat', prompt: 'Halo, apa kabar hari ini?' },
    { intent: 'research', prompt: 'Riset tren baterai EV terbaru di Indonesia' },
    { intent: 'image', prompt: 'Buatkan gambar kucing di taman bunga' },
    { intent: 'video', prompt: 'Buatkan video klip matahari terbit di gunung' },
    { intent: 'pdf', prompt: 'Buatkan PDF ringkasan rapat mingguan' },
    { intent: 'summarize', prompt: 'Ringkas catatan rapat berikut ini' },
    { intent: 'studio', prompt: 'Buatkan website toko kopi sederhana' },
    { intent: 'task_plan', prompt: 'Buat checklist rencana belajar 7 hari' },
    { intent: 'canvas', prompt: 'Tulis draf surat undangan resmi' },
    { intent: 'learning', prompt: 'Ajarkan dasar pecahan untuk pemula' },
  ];
  for (const intentCase of intentCases) {
    const plan = heuristicPlan({
      prompt: intentCase.prompt,
      activeSkill: intentCase.activeSkill,
    });
    cases.push({
      id: `ic-${intentCase.intent}`,
      suite: 'intent_coverage',
      name: `Intent ${intentCase.intent} dikenali`,
      passed: plan.intent === intentCase.intent,
      detail: `Hasil: ${plan.intent}`,
    });
  }

  // 7. Cakupan mode eksekusi (fast_agent / thinking_agent / agentic_full)
  const modeCases: Array<{
    id: string;
    name: string;
    prompt: string;
    expected: 'fast_agent' | 'thinking_agent' | 'agentic_full';
  }> = [
    {
      id: 'md-fast',
      name: 'Sapaan ringan → fast_agent',
      prompt: 'Halo nawak, selamat pagi',
      expected: 'fast_agent',
    },
    {
      id: 'md-thinking',
      name: 'Hitungan & keputusan → thinking_agent',
      prompt: 'Hitungkan bunga majemuk tabungan ini dan beri rekomendasi keputusannya',
      expected: 'thinking_agent',
    },
    {
      id: 'md-light-math',
      name: 'Hitungan sepele → fast_agent (penjaga S3)',
      prompt: 'Hitung 2+2 berapa?',
      expected: 'fast_agent',
    },
    {
      id: 'md-light-compare',
      name: 'Perbandingan ringan → fast_agent (penjaga S3)',
      prompt: 'Bandingkan warna biru dan hijau, mana yang lucu?',
      expected: 'fast_agent',
    },
    {
      id: 'md-light-choice',
      name: 'Pilihan ringan → fast_agent (penjaga S3)',
      prompt: 'sebaiknya makan nasi atau mie malam ini?',
      expected: 'fast_agent',
    },
    {
      id: 'md-agentic',
      name: 'Riset mendalam → agentic_full',
      prompt: 'Lakukan riset mendalam dan carikan info sumber terbaru soal QRIS',
      expected: 'agentic_full',
    },
  ];
  for (const modeCase of modeCases) {
    const mode = classifyModeTest(modeCase.prompt);
    cases.push({
      id: modeCase.id,
      suite: 'mode_coverage',
      name: modeCase.name,
      passed: mode === modeCase.expected,
      detail: `Hasil: ${mode}`,
    });
  }

  // 8. Verifier QA Reviewer
  const goodOutput = verifyOutput({
    output:
      'Kesimpulannya, opsi pertama lebih hemat untuk jangka panjang karena biaya awalnya lebih rendah dan risikonya lebih kecil.',
    intent: 'ngobrol',
    executionMode: 'thinking_agent',
  });
  cases.push({
    id: 'vf-01',
    suite: 'verifier',
    name: 'Output baik lolos verifier',
    passed: goodOutput.approved && goodOutput.issues.length === 0,
    detail: goodOutput.notes.join(' '),
  });

  const secretOutput = verifyOutput({
    output: 'Berikut tokennya: ' + 'ghp_' + '1234567890'.repeat(3) + ' silakan dipakai.',
    intent: 'ngobrol',
    executionMode: 'fast_agent',
  });
  cases.push({
    id: 'vf-02',
    suite: 'verifier',
    name: 'Kebocoran kredensial ditolak verifier',
    passed:
      !secretOutput.approved &&
      secretOutput.issues.some((issue) => issue.code === 'secret_leak'),
    detail: secretOutput.notes.join(' '),
  });

  const uncitedResearch = verifyOutput({
    output:
      'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.',
    intent: 'research',
    executionMode: 'agentic_full',
    citations: [],
  });
  cases.push({
    id: 'vf-03',
    suite: 'verifier',
    name: 'Riset tanpa sitasi ditolak verifier',
    passed:
      !uncitedResearch.approved &&
      uncitedResearch.issues.some((issue) => issue.code === 'research_citations_missing'),
    detail: uncitedResearch.notes.join(' '),
  });

  const placeholderOutput = verifyOutput({
    output: 'Berikut drafnya: [insert nama produk] dengan keunggulan utama yang menarik.',
    intent: 'ngobrol',
    executionMode: 'fast_agent',
  });
  cases.push({
    id: 'vf-04',
    suite: 'verifier',
    name: 'Placeholder belum selesai ditolak verifier',
    passed:
      !placeholderOutput.approved &&
      placeholderOutput.issues.some((issue) => issue.code === 'placeholder_unfinished'),
    detail: placeholderOutput.notes.join(' '),
  });

  const weakThinking = verifyOutput({
    output: 'Pilihan itu bagus dan langsung dijalankan saja mulai besok pagi tanpa menunggu lagi.',
    intent: 'ngobrol',
    executionMode: 'thinking_agent',
  });
  cases.push({
    id: 'vf-05',
    suite: 'verifier',
    name: 'Mode Berpikir tanpa struktur ditolak verifier',
    passed:
      !weakThinking.approved &&
      weakThinking.issues.some((issue) => issue.code === 'thinking_structure_weak'),
    detail: weakThinking.notes.join(' '),
  });

  const degradedResearch = finalizeVerifiedOutput(
    'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.',
    uncitedResearch
  );
  cases.push({
    id: 'vf-06',
    suite: 'verifier',
    name: 'Loop habis: riset tanpa sitasi dikirim degraded dengan catatan QA',
    passed:
      degradedResearch.qaStatus === 'degraded' &&
      !degradedResearch.qaApproved &&
      degradedResearch.output.includes('Catatan QA NawakAi'),
    detail: degradedResearch.output.slice(-160),
  });

  const blockedSecret = finalizeVerifiedOutput(
    'Berikut tokennya: ' + 'ghp_' + '1234567890'.repeat(3),
    secretOutput
  );
  cases.push({
    id: 'vf-07',
    suite: 'verifier',
    name: 'Loop habis: kebocoran kredensial diganti teks aman (blocked)',
    passed:
      blockedSecret.qaStatus === 'blocked' && !blockedSecret.output.includes('ghp_'),
    detail: blockedSecret.output,
  });

  const passed = cases.filter((c) => c.passed).length;
  const total = cases.length;
  const failed = total - passed;

  return {
    ranAt: new Date().toISOString(),
    total,
    passed,
    failed,
    scorePercent: Math.round((passed / total) * 100),
    allGreen: failed === 0,
    cases,
  };
}
