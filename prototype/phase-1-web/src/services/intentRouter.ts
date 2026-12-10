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
