import type { AttachmentItem, RoutingDestination, RoutingResult } from '../types/nawakai';

export interface RoutingInput {
  text: string;
  originSurface: 'Voice' | 'Ngobrol' | 'Studio' | 'Home';
  attachments?: AttachmentItem[];
  forcedMode?: 'NGOBROL' | 'STUDIO';
}

const HIGH_IMPACT_PATTERNS = [
  /\b(publish|deploy|release|hapus permanen|delete all|drop table|transfer|bayar|spend|kirim email|send message|push to main|merge main)\b/i,
];

const STUDIO_PATTERNS = [
  /\b(aplikasi android|android app|apk|jetpack compose|kotlin|website|web app|toko online|e-commerce|portofolio|portfolio|game|platformer|multi-?file|perbaiki bug|fix bug|debug|scaffold|dashboard app|kode project|code workspace)\b/i,
];

const NGOBROL_PATTERNS = [
  /\b(caption|instagram|sosmed|artikel|tulis|write|ringkas|summarize|summary|pdf|dokumen|document|poster|gambar|image|ilustrasi|brainstorm|riset|research|jelaskan|explain|email draft|terjemahkan|translate)\b/i,
];

const AMBIGUOUS_PATTERNS = [
  /^(bantu saya|help me|tolong|halo|hi|test|cek|mulai|apa saja|\?+)$/i,
];

export function routeIntent(input: RoutingInput): RoutingResult {
  const cleanText = input.text.trim();
  const lower = cleanText.toLowerCase();
  const hasCodeAttachment = (input.attachments ?? []).some((a) => a.type === 'code');

  const requiresApproval = HIGH_IMPACT_PATTERNS.some((re) => re.test(lower));
  const approvalReason = requiresApproval
    ? 'Permintaan menyebut aksi berdampak tinggi (publikasi/hapus/eksternal). Di Phase 1, konfirmasi eksplisit wajib sebelum simulasi dijalankan.'
    : undefined;

  if (input.forcedMode) {
    const isStudio = input.forcedMode === 'STUDIO';
    return {
      destination: input.forcedMode,
      reason: isStudio
        ? 'Diarahkan ke NawakStudio berdasarkan pilihan manual Anda untuk workspace project multi-file.'
        : 'Diarahkan ke NawakNgobrol berdasarkan pilihan manual Anda untuk percakapan dan hasil cepat.',
      confidence: 1.0,
      suggestedSkills: isStudio
        ? ['skill-android-scaffold', 'skill-code-debug']
        : ['skill-copywriter', 'skill-pdf-summary'],
      requiresApproval,
      approvalReason,
      taskPlan: isStudio
        ? [
            'Analisis tujuan & arsitektur project',
            'Siapkan struktur file & template lokal',
            'Tampilkan pratinjau & simulasi log build',
          ]
        : [
            'Pahami konteks & lampiran pengguna',
            'Susun draf atau ringkasan terstruktur',
            'Sajikan hasil dengan opsi tindak lanjut',
          ],
      executionMode: 'PREVIEW_ONLY',
    };
  }

  if (cleanText.length < 4 || AMBIGUOUS_PATTERNS.some((re) => re.test(cleanText))) {
    return {
      destination: 'NEEDS_CLARIFICATION',
      reason:
        'Permintaan masih terlalu umum untuk memilih antara obrolan cepat (Ngobrol) atau pembangunan project (Studio).',
      confidence: 0.42,
      suggestedSkills: ['skill-brainstorm', 'skill-task-planner'],
      requiresApproval: false,
      taskPlan: ['Minta satu klarifikasi singkat kepada pengguna'],
      executionMode: 'PREVIEW_ONLY',
      clarificationPrompt:
        'Apakah Anda ingin membuat konten/ringkasan cepat di NawakNgobrol, atau membangun aplikasi/website di NawakStudio?',
    };
  }

  // Whole-sentence evaluation: handle negation or mixed intents like "jelaskan cara kerja android tanpa membuat project"
  const asksExplanationOnly =
    /\b(jelaskan|apa itu|perbedaan|explain|ringkas|tips)\b/i.test(lower) &&
    !/\b(buat aplikasi|bangun website|buat game|scaffold|perbaiki bug)\b/i.test(lower);

  const matchesStudio = !asksExplanationOnly && (STUDIO_PATTERNS.some((re) => re.test(lower)) || hasCodeAttachment);
  const matchesNgobrol = NGOBROL_PATTERNS.some((re) => re.test(lower));

  let destination: RoutingDestination = 'NGOBROL';
  let reason =
    'Permintaan cocok untuk respons cepat, penulisan, atau analisis ringan di NawakNgobrol (aturan lokal preview).';
  let confidence = 0.78;
  let suggestedSkills = ['skill-copywriter', 'skill-research'];
  let taskPlan = [
    'Intent Analyst memetakan permintaan ke NawakNgobrol',
    'Ngobrol Specialist menyusun respons bebas-alur & artifact lokal',
    'QA Reviewer menandai output sebagai Preview mode',
  ];

  if (matchesStudio && !matchesNgobrol) {
    destination = 'STUDIO';
    reason =
      'Permintaan membutuhkan pembuatan atau perbaikan project terstruktur (kode, file tree, dan pratinjau) di NawakStudio.';
    confidence = 0.91;
    suggestedSkills = ['skill-android-scaffold', 'skill-web-builder', 'skill-code-debug'];
    taskPlan = [
      'Intent Analyst mengklasifikasikan tugas pembangunan project',
      'Planner menyusun daftar file demo & arsitektur',
      'Studio Engineer menyiapkan workspace & simulasi preview',
    ];
  } else if (matchesStudio && matchesNgobrol) {
    // Example: "buat gambar poster untuk website toko online" vs "bangun website toko online dengan ringkasan"
    if (/\b(buat aplikasi|bangun website|buat website|buat game|perbaiki bug)\b/i.test(lower)) {
      destination = 'STUDIO';
      reason =
        'Fokus utama kalimat adalah membangun produk digital multi-file, sehingga diarahkan ke NawakStudio.';
      confidence = 0.85;
      suggestedSkills = ['skill-web-builder', 'skill-android-scaffold'];
      taskPlan = [
        'Identifikasi tipe project & tujuan utama',
        'Buat struktur file awal di NawakStudio',
        'Tampilkan rencana kerja & pratinjau interaktif',
      ];
    }
  } else if (/\b(pdf|ringkas|summarize)\b/i.test(lower)) {
    suggestedSkills = ['skill-pdf-summary', 'skill-doc-writer'];
    reason = 'Permintaan ringkasan atau dokumen lebih tepat ditangani di NawakNgobrol dengan kartu artifact.';
    confidence = 0.89;
  } else if (/\b(poster|gambar|image|ilustrasi)\b/i.test(lower)) {
    suggestedSkills = ['skill-image-concept', 'skill-copywriter'];
    reason = 'Permintaan konsep visual atau poster diarahkan ke NawakNgobrol dengan pratinjau konsep lokal.';
    confidence = 0.87;
  } else if (cleanText.split(/\s+/).length <= 2 && !matchesNgobrol && !matchesStudio) {
    return {
      destination: 'NEEDS_CLARIFICATION',
      reason: 'Konteks singkat ini bisa berarti diskusi ringan atau pembuatan project. Perlu satu klarifikasi.',
      confidence: 0.51,
      suggestedSkills: ['skill-brainstorm'],
      requiresApproval: false,
      taskPlan: ['Tanyakan workspace tujuan kepada pengguna'],
      executionMode: 'PREVIEW_ONLY',
      clarificationPrompt: `Untuk "${cleanText}", apakah Anda ingin berdiskusi di Ngobrol atau membuka workspace project di Studio?`,
    };
  }

  return {
    destination,
    reason,
    confidence,
    suggestedSkills,
    requiresApproval,
    approvalReason,
    taskPlan,
    executionMode: 'PREVIEW_ONLY',
  };
}

export const APP_CURRENT_VERSION = '0.10.0-beta';
export const APP_VERSION_CODE = 17;

export function compareSemVer(candidate: string, current: string): number {
  const parse = (v: string) => {
    const clean = v.trim().replace(/^v/i, '');
    const [core, pre = ''] = clean.split('-', 2);
    const nums = core.split('.').map((n) => parseInt(n, 10) || 0);
    return {
      major: nums[0] ?? 0,
      minor: nums[1] ?? 0,
      patch: nums[2] ?? 0,
      pre,
    };
  };
  const a = parse(candidate);
  const b = parse(current);
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (!a.pre && b.pre) return 1;
  if (a.pre && !b.pre) return -1;
  return a.pre.localeCompare(b.pre);
}

export interface AssistantReplyPayload {
  thinkingSteps: import('../types/nawakai').ThinkingStep[];
  thinkingSummary: string;
  content: string;
  artifact?: import('../types/nawakai').ArtifactSummary;
  codeBlock?: { language: string; code: string };
  imagePreviewLabel?: string;
}

export function buildThinkingSteps(params: {
  prompt: string;
  attachments?: AttachmentItem[];
  toolMode?: import('../types/nawakai').ComposerToolMode | null;
  personalIntelligence?: boolean;
  nickname?: string;
}): import('../types/nawakai').ThinkingStep[] {
  const clean = params.prompt.trim();
  const lower = clean.toLowerCase();
  const atts = params.attachments ?? [];
  const wantsInspection = /\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\b/i.test(lower);
  const steps: import('../types/nawakai').ThinkingStep[] = [];

  if (wantsInspection && atts.length === 0 && clean.split(/\s+/).length <= 5) {
    steps.push(
      {
        id: 'step-1',
        kind: 'intent',
        title: `Memeriksa konteks permintaan "${clean}"`,
        detail: 'Mencari berkas, gambar, atau tautan yang dilampirkan pada pesan.',
      },
      {
        id: 'step-2',
        kind: 'context',
        title: 'Memeriksa lampiran & isi ruang kerja lokal',
        detail: 'Tidak ditemukan lampiran foto, dokumen, maupun potongan kode yang disematkan.',
      },
      {
        id: 'step-3',
        kind: 'compose',
        title: 'Menyusun klarifikasi singkat yang siap ditindaklanjuti',
        detail: 'Meminta pengguna melampirkan berkas atau menempelkan materi lewat tombol +.',
      }
    );
    return steps;
  }

  steps.push({
    id: 'step-1',
    kind: 'intent',
    title: 'Memahami maksud & tujuan permintaan',
    detail: `Menganalisis pesan "${clean.slice(0, 56)}${clean.length > 56 ? '…' : ''}" untuk menentukan struktur jawaban terbaik.`,
  });

  if (atts.length > 0) {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: `Memeriksa ${atts.length} lampiran tersemat`,
      detail: `Mengambil ringkasan dari ${atts.map((a) => a.name).join(', ')}.`,
    });
  } else if (params.personalIntelligence) {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Menyelaraskan dengan Kecerdasan Personal lokal',
      detail: `Menggunakan gaya ringkas & preferensi lokal untuk ${params.nickname || 'Nawak'}.`,
    });
  } else {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Mengorganisasi poin penting & referensi lokal',
      detail: 'Menentukan langkah kerja yang relevan tanpa klaim model eksternal.',
    });
  }

  if (params.toolMode === 'image') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Merancang konsep visual & komposisi warna',
      detail: 'Menyesuaikan palet tema Material You & tata letak fokus visual.',
    });
  } else if (params.toolMode === 'canvas') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyiapkan struktur Canvas & kode awal',
      detail: 'Membentuk draf artifact yang bisa langsung dilanjutkan ke NawakStudio.',
    });
  } else if (params.toolMode === 'research') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyusun laporan Deep Research terstruktur',
      detail: 'Memecah topik menjadi ringkasan eksekutif, temuan inti, dan rekomendasi.',
    });
  } else if (params.toolMode === 'learning') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyusun panduan pembelajaran bertahap',
      detail: 'Membagi materi menjadi konsep dasar, contoh konkret, dan latihan singkat.',
    });
  } else {
    steps.push({
      id: 'step-3',
      kind: 'compose',
      title: 'Merapikan draf jawaban & tindak lanjut',
      detail: 'Memformat hasil ke poin terstruktur agar mudah dibaca, disalin, atau dibacakan.',
    });
  }

  return steps;
}

export function generateLocalAssistantPayload(params: {
  prompt: string;
  attachments?: AttachmentItem[];
  toolMode?: import('../types/nawakai').ComposerToolMode | null;
  personalIntelligence?: boolean;
  nickname?: string;
  themeName?: string;
}): AssistantReplyPayload {
  const clean = params.prompt.trim();
  const lower = clean.toLowerCase();
  const atts = params.attachments ?? [];
  const routing = routeIntent({ text: clean, originSurface: 'Ngobrol', attachments: atts });
  const thinkingSteps = buildThinkingSteps(params);

  const wantsInspection = /\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\b/i.test(lower);
  if (wantsInspection && atts.length === 0 && clean.split(/\s+/).length <= 5) {
    return {
      thinkingSteps,
      thinkingSummary: 'Belum ada dokumen atau gambar terlampir',
      content:
        'Sepertinya file, gambar, tautan, atau teksnya belum terlampir di pesan kamu.\n\nSilakan ketuk tombol + di kiri bawah untuk melampirkan foto, dokumen, atau tempelkan apa yang ingin dicek, nanti langsung saya periksa.',
    };
  }

  const attachmentNote =
    atts.length > 0
      ? `\n\nLampiran yang terbaca (lokal): ${atts.map((a) => `\`${a.name}\` (${a.sizeLabel})`).join(', ')}.`
      : '';

  let content = `Berikut rangkuman terstruktur untuk: **${clean}**${attachmentNote}\n\n• **Inti Permintaan**: Menyusun langkah konkret yang ringkas, terarah, dan langsung siap dipakai.\n• **Langkah Eksekusi**: Gunakan hasil di bawah untuk langsung diterapkan, atau ketuk **Salin** / **Bacakan** sesuai kebutuhan.\n• **Tindak Lanjut**: Bila butuh pengembangan multi-file atau prototipe UI, lanjutkan percakapan ini ke **NawakStudio**.`;

  let artifact: import('../types/nawakai').ArtifactSummary | undefined;
  let codeBlock: { language: string; code: string } | undefined;
  let imagePreviewLabel: string | undefined;

  if (params.toolMode === 'research') {
    content = `**Laporan Deep Research — ${clean}**${attachmentNote}\n\n1. **Ringkasan Eksekutif**\nFokus utama diarahkan pada konsistensi arsitektur, ketahanan state lokal, dan kejelasan pengalaman pengguna lintas layar.\n\n2. **Temuan Utama**\n• Pemisahan aturan routing dan state lokal menjaga respons tetap deterministik & mudah diuji.\n• Dukungan tema Material You (Android 17) memastikan kontras dan identitas visual seragam.\n\n3. **Rekomendasi Aksi**\nVerifikasi alur utama melalui draf artifact terlampir sebelum masuk ke tahap produksi.`;
    artifact = {
      id: `art-${Date.now()}`,
      title: 'Deep-Research-Report.md',
      kind: 'document',
      summary: 'Laporan riset terstruktur + rekomendasi implementasi.',
      previewContent: content,
    };
  } else if (params.toolMode === 'learning') {
    content = `**Pembelajaran Terpandu — ${clean}**${attachmentNote}\n\n• **Langkah 1 · Konsep Dasar**: Pahami tujuan inti dan batasan masalah sebelum menulis solusi.\n• **Langkah 2 · Contoh Praktis**: Pecah pekerjaan menjadi unit kecil yang mudah diverifikasi satu per satu.\n• **Langkah 3 · Latihan Cek Mandiri**: Coba terapkan pada satu studi kasus kecil terlebih dulu. Mau lanjut ke bagian mana?`;
  } else if (params.toolMode === 'canvas' || routing.destination === 'STUDIO') {
    content = `Workspace **Canvas / NawakStudio** siap disusun untuk permintaan ini.${attachmentNote}\n\nSaya menyiapkan kerangka struktur awalnya di bawah—Anda dapat langsung membukanya sebagai proyek interaktif lewat opsi **Lanjutkan di NawakStudio**.`;
    codeBlock = {
      language: 'kotlin',
      code: `// Kerangka Canvas NawakAi\ndata class NawakCanvasSpec(\n  val topic: String = "${clean.replace(/"/g, "'").slice(0, 40)}",\n  val surface: String = "NawakStudio"\n)`,
    };
    artifact = {
      id: `art-${Date.now()}`,
      title: 'Canvas-Draft-Spec.md',
      kind: 'plan',
      summary: 'Kerangka kerja Canvas siap lanjut ke Studio.',
      previewContent: content,
    };
  } else if (params.toolMode === 'image' || lower.includes('poster') || lower.includes('gambar') || lower.includes('image')) {
    content = `Konsep visual telah dirancang sesuai palet **${params.themeName || 'Material You'}**:${attachmentNote}\n\n• **Komposisi**: Headline kontras tinggi di sepertiga atas, objek fokus simetris di tengah, dan CTA ringkas di bagian bawah.\n• **Nuansa Warna**: Latar bersih dengan aksen dinamis mengikuti tema aktif perangkat.`;
    imagePreviewLabel = 'Pratinjau Konsep Visual Lokal (Material 3 Expressive Layout)';
  } else if (lower.includes('caption') || lower.includes('instagram')) {
    content = `Berikut 3 variasi caption siap pakai untuk permintaan Anda:${attachmentNote}\n\n1. **Ringkas & Hangat**\n"Mulai hari dengan langkah kecil yang konsisten. Cerita baru selalu berawal dari kebiasaan sederhana."\n\n2. **Informatif**\n"Dirancang untuk alur kerja yang lebih tenang—satu tempat untuk ide, catatan, dan eksekusi."\n\n3. **Ajakan Interaksi**\n"Bagian mana yang paling sering Anda kerjakan lebih dulu pagi ini? Tulis di kolom komentar."`;
    artifact = {
      id: `art-${Date.now()}`,
      title: 'Draf-Caption-Sosmed.md',
      kind: 'document',
      summary: '3 variasi copywriting + saran call-to-action.',
      previewContent: content,
    };
  } else if (lower.includes('pdf') || lower.includes('ringkas') || atts.length > 0) {
    content = `Ringkasan terstruktur siap ditinjau:${attachmentNote}\n\n• **Inti Bahasan**: Penyelarasan konteks percakapan, lampiran pengguna, dan rencana tindak lanjut.\n• **Keputusan Utama**: Sorot prioritas terpenting yang langsung dapat dieksekusi.\n• **Tindak Lanjut**: Buka kartu artifact di bawah atau simpan ke Library lokal.`;
    artifact = {
      id: `art-${Date.now()}`,
      title: 'Ringkasan-Dokumen.md',
      kind: 'document',
      summary: 'Poin keputusan utama & daftar tindak lanjut.',
      previewContent: content,
    };
  }

  return {
    thinkingSteps,
    thinkingSummary: `Menampilkan proses berpikir · ${thinkingSteps.length} langkah`,
    content,
    artifact,
    codeBlock,
    imagePreviewLabel,
  };
}
