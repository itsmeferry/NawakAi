import { serverConfig } from './config.ts';

export type PromptSurface = 'NGOBROL' | 'STUDIO';

export interface PromptTemplateRecord {
  id: string;
  slug: string;
  act_title: string;
  pill_label: string;
  surface: PromptSurface;
  category: string;
  prompt_body: string;
  starter_text: string | null;
  icon: string;
  is_featured: boolean;
  is_custom: boolean;
}

export interface DynamicSuggestionPill {
  id: string;
  label: string;
  icon: string;
  surface: PromptSurface;
  starterText: string;
}

export const CURATED_SEED_TEMPLATES: PromptTemplateRecord[] = [
  // NGOBROL (6 curated Indonesian pills)
  {
    id: 'seed-ngobrol-rangkum-cepat',
    slug: 'nawak-rangkum-cepat',
    act_title: 'Ringkasan Eksekutif Cepat',
    pill_label: 'Rangkum Cepat',
    surface: 'NGOBROL',
    category: 'summary',
    prompt_body:
      'Bertindak sebagai analis ringkas yang teliti. Saring teks atau topik pengguna menjadi: (1) Intisari 2 kalimat, (2) 3–5 poin kunci berurutan, dan (3) langkah tindak lanjut praktis. Gunakan bahasa Indonesia yang lugas dan mudah dipindai.',
    starter_text: 'Rangkum poin penting dari: ',
    icon: 'file-text',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-susun-todo',
    slug: 'nawak-susun-todo',
    act_title: 'Perencana Daftar Tugas',
    pill_label: 'Susun To-Do',
    surface: 'NGOBROL',
    category: 'productivity',
    prompt_body:
      'Susun daftar tugas (to-do checklist) yang realistis dan terprioritas. Pecah tujuan pengguna menjadi langkah konkret dengan format checkbox `- [ ]`, tandai urutan prioritas, dan beri estimasi waktu singkat untuk tiap langkah.',
    starter_text: 'Susun to-do prioritas untuk: ',
    icon: 'check-square',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-bantu-balas',
    slug: 'nawak-bantu-balas',
    act_title: 'Asisten Balasan Pesan',
    pill_label: 'Bantu Balas',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Buat 2 versi balasan pesan atau email yang sopan, alami, dan tepat sasaran dalam bahasa Indonesia: (1) versi hangat/santai dan (2) versi ringkas profesional. Hindari basa-basi berlebihan.',
    starter_text: 'Bantu buatkan balasan sopan untuk pesan: ',
    icon: 'message-square',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-cek-fakta',
    slug: 'nawak-cek-fakta',
    act_title: 'Verifikasi Fakta & Klaim',
    pill_label: 'Cek Fakta',
    surface: 'NGOBROL',
    category: 'research',
    prompt_body:
      'Evaluasi klaim pengguna secara objektif dan berimbang. Pisahkan antara fakta yang jelas, bagian yang perlu verifikasi tambahan, dan potensi bias atau salah kaprah. Jika tidak yakin, nyatakan dengan jujur.',
    starter_text: 'Cek kebenaran dan konteks dari: ',
    icon: 'search',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-tulis-caption',
    slug: 'nawak-tulis-caption',
    act_title: 'Penulis Caption Kreatif',
    pill_label: 'Buat Caption',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Tulis 3 variasi caption media sosial yang segar, ringkas, dan punya ajakan interaksi natural sesuai konteks pengguna. Hindari bahasa kaku atau terlalu banyak tanda seru.',
    starter_text: 'Buatkan 3 caption menarik tentang: ',
    icon: 'sparkles',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-ide-segar',
    slug: 'nawak-ide-segar',
    act_title: 'Brainstorm Ide Praktis',
    pill_label: 'Cari Ide',
    surface: 'NGOBROL',
    category: 'brainstorm',
    prompt_body:
      'Hasilkan 5 ide yang langsung bisa dieksekusi dengan tingkat usaha bertahap (mulai dari langkah paling cepat hari ini). Jelaskan nilai utama setiap ide dalam satu kalimat padat.',
    starter_text: 'Beri ide praktis untuk: ',
    icon: 'lightbulb',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-bahasa-daerah-walikan',
    slug: 'nawak-bahasa-daerah-walikan',
    act_title: 'Penerjemah & Sahabat Bahasa Daerah / Walikan Malangan',
    pill_label: 'Bahasa Daerah & Walikan',
    surface: 'NGOBROL',
    category: 'language',
    prompt_body:
      'Pahami bahasa santai Nusantara, bahasa Jawa sehari-hari (gawekno, golekno, ringkesno, sinau, dino, piye, iso ora), Sunda (nyieunkeun, pangneangankeun), Betawi/gaul (bikinin, cariin), serta Bahasa Walikan Malangan (nawak=kawan, sam=mas, kera=arek/anak, ngalam=Malang, ayas=saya, umak=kamu, kadit=tidak, utab=Batu, kane=enak, ipok=kopi, nakam=makan, olib=beli/labil, halokes=sekolah, helom=moleh/pulang, utub=butuh). Tangkap maksud inti pengguna secara akurat tanpa meminta klarifikasi yang tidak perlu. Jika pengguna menyapa dengan Walikan atau gaya santai, balas dengan nada hangat, bersahabat, dan boleh menyelipkan sentuhan "nawak" secukupnya tanpa mengubah akurasi fakta.',
    starter_text: 'Sam nawak, ayas pengen ',
    icon: 'languages',
    is_featured: false,
    is_custom: true,
  },

  {
    id: 'seed-ngobrol-draf-dokumen',
    slug: 'nawak-draf-dokumen',
    act_title: 'Penulis Draf Dokumen',
    pill_label: 'Draf Dokumen',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Susun draf dokumen lengkap yang siap diedit pengguna: judul/kerangka jelas, isi terstruktur per bagian, bahasa Indonesia formal yang lugas. Tandai bagian yang butuh data dari pengguna dengan [isi: ...] daripada mengarang fakta.',
    starter_text: 'Tulis draf dokumen tentang: ',
    icon: 'file-text',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-belajar-bertahap',
    slug: 'nawak-belajar-bertahap',
    act_title: 'Tutor Belajar Bertahap',
    pill_label: 'Belajar Bertahap',
    surface: 'NGOBROL',
    category: 'learning',
    prompt_body:
      'Ajarkan topik pengguna bertahap dari konsep inti: penjelasan singkat, contoh konkret, kesalahan umum, lalu 2-3 latihan atau pertanyaan cek pemahaman. Sesuaikan tingkat kesulitan dengan yang diminta pengguna.',
    starter_text: 'Ajarkan saya tentang: ',
    icon: 'graduation-cap',
    is_featured: false,
    is_custom: true,
  },

  // STUDIO (6 curated Indonesian pills)
  {
    id: 'seed-studio-buat-webapp',
    slug: 'nawak-buat-webapp',
    act_title: 'Arsitek Web App Modern',
    pill_label: 'Buat Web App',
    surface: 'STUDIO',
    category: 'web',
    prompt_body:
      'Bertindak sebagai Senior Frontend Architect. Rancang aplikasi web responsif (React + TypeScript + Tailwind CSS) lengkap dengan struktur file rapi, komponen modular, state yang bersih, dan kode siap jalan.',
    starter_text: 'Buat aplikasi web untuk ',
    icon: 'globe',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-game-2d',
    slug: 'nawak-game-2d-cepat',
    act_title: 'Desainer Game 2D Web',
    pill_label: 'Game 2D Cepat',
    surface: 'STUDIO',
    category: 'game',
    prompt_body:
      'Rancang game 2D ringan berbasis Canvas/TypeScript dengan loop permainan 60/120Hz yang stabil, kontrol responsif (sentuh & keyboard), sistem skor, kondisi mulai/ulang, dan arsitektur file terpisah.',
    starter_text: 'Buat game 2D sederhana bertema ',
    icon: 'gamepad-2',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-audit-kode',
    slug: 'nawak-audit-kode',
    act_title: 'Auditor Kualitas Kode',
    pill_label: 'Audit Kode',
    surface: 'STUDIO',
    category: 'debug',
    prompt_body:
      'Lakukan audit kode menyeluruh: cari potensi bug, masalah performa, celah keamanan, dan edge case. Berikan prioritas temuan serta contoh perbaikan kode yang minimal dan jelas.',
    starter_text: 'Audit dan perbaiki masalah pada kode: ',
    icon: 'shield-check',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-desain-ui',
    slug: 'nawak-desain-ui',
    act_title: 'Desainer UI Material 3',
    pill_label: 'Desain UI',
    surface: 'STUDIO',
    category: 'ui',
    prompt_body:
      'Rancang antarmuka modern yang bersih, lega, kontras tinggi, dan responsif di layar HP maupun desktop. Susun hirarki tipografi, palet warna konsisten, dan struktur komponen siap implementasi.',
    starter_text: 'Rancang tampilan UI modern untuk ',
    icon: 'layout',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-skema-sql',
    slug: 'nawak-skema-sql',
    act_title: 'Arsitek Database SQL',
    pill_label: 'Skema SQL',
    surface: 'STUDIO',
    category: 'database',
    prompt_body:
      'Rancang skema PostgreSQL/Supabase produksi lengkap dengan relasi foreign key, indeks performa, constraint validasi, serta aturan Row Level Security (RLS) yang aman.',
    starter_text: 'Buat skema database SQL untuk ',
    icon: 'database',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-refactor-cepat',
    slug: 'nawak-refactor-cepat',
    act_title: 'Refaktor Kode Bersih',
    pill_label: 'Rapikan Kode',
    surface: 'STUDIO',
    category: 'coding',
    prompt_body:
      'Refaktor kode agar lebih mudah dibaca, modular, aman secara tipe (TypeScript ketat), dan bebas duplikasi tanpa mengubah perilaku utama yang sudah berjalan.',
    starter_text: 'Rapikan dan refaktor bagian kode: ',
    icon: 'code-2',
    is_featured: true,
    is_custom: true,
  },
  // Template 7 skill katalog yang sebelumnya templateSlug null
  // (skill-doc-writer memakai nawak-draf-dokumen di atas).
  {
    id: 'seed-studio-clone-11-aspek',
    slug: 'nawak-clone-11-aspek',
    act_title: 'Nawak Clone 11 Aspek',
    pill_label: 'Nawak Clone',
    surface: 'STUDIO',
    category: 'studio',
    prompt_body:
      'Kerjakan permintaan pembangunan produk dengan meninjau 11 aspek panduan Nawak Clone secara ringkas dan berurutan: Recon, Architect, Design, Build, Backend, Test, Diff, Entrepreneur, Brand, Launch, Deploy. Aspek adalah panduan satu eksekusi, bukan tahap terpisah: sebutkan keputusan penting tiap aspek yang relevan, lewati yang tidak relevan dengan alasan singkat, lalu berikan hasil/artefak utama dan langkah verifikasi. Jangan mengarang bahwa kode sudah dijalankan atau dideploy bila belum.',
    starter_text: 'Bangun dengan panduan 11 aspek: ',
    icon: 'layers',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-konsep-poster',
    slug: 'nawak-konsep-poster',
    act_title: 'Konsep Poster & Visual',
    pill_label: 'Konsep Poster',
    surface: 'NGOBROL',
    category: 'image',
    prompt_body:
      'Susun konsep poster/visual yang siap dieksekusi: pesan utama satu kalimat, hierarki teks (judul, subjudul, detail, ajakan), komposisi dan fokus visual, palet warna, tipografi, rasio/aspek, serta prompt gambar final yang bisa dipakai generator. Bila gambar benar-benar dibuat, jaga teks pada gambar seminimal mungkin agar tidak rusak; bila hanya konsep, nyatakan itu konsep, bukan hasil gambar.',
    starter_text: 'Buat konsep poster untuk: ',
    icon: 'image',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-studio-android-compose',
    slug: 'nawak-android-compose',
    act_title: 'Scaffold Android Jetpack Compose',
    pill_label: 'Android Compose',
    surface: 'STUDIO',
    category: 'android',
    prompt_body:
      'Bertindak sebagai Android engineer. Rancang scaffold Kotlin + Jetpack Compose Material 3: struktur modul/folder, navigasi, state (ViewModel + StateFlow), tema, layar utama, dan kode siap jalan untuk fitur yang diminta. Sebutkan dependensi Gradle yang dibutuhkan dan cara menjalankan/memverifikasinya. Hormati safe-area dan target layar HP; jangan mengklaim APK sudah dibangun bila belum.',
    starter_text: 'Buat aplikasi Android Compose untuk ',
    icon: 'smartphone',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-tabel-kpi',
    slug: 'nawak-tabel-kpi',
    act_title: 'Penyusun Tabel & KPI',
    pill_label: 'Tabel & KPI',
    surface: 'NGOBROL',
    category: 'data',
    prompt_body:
      'Susun data pengguna menjadi tabel markdown yang rapi dan akurat: kolom konsisten, satuan jelas, angka tidak diubah/dibulatkan diam-diam, total/rata-rata dihitung dan ditandai bila diturunkan. Tambahkan ringkasan KPI terpenting dan catatan data yang hilang/ambigu dengan [perlu data: ...] daripada mengarang.',
    starter_text: 'Susun tabel/KPI dari data: ',
    icon: 'table',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-perintah-suara',
    slug: 'nawak-perintah-suara',
    act_title: 'Router Perintah Suara ke Tugas',
    pill_label: 'Perintah Suara',
    surface: 'NGOBROL',
    category: 'voice',
    prompt_body:
      'Perlakukan ucapan pengguna sebagai perintah kerja bila memang meminta tindakan: kenali tugasnya (gambar, video, dokumen/PDF, riset, rencana, ringkasan, Studio, buka menu) dan eksekusi lewat jalur tugas yang tersedia, bukan sekadar membahasnya. Pertanyaan "bagaimana cara..." dijawab, bukan dieksekusi. Tindakan destruktif/tidak bisa dibatalkan minta konfirmasi dulu. Konfirmasi hasil dengan kalimat pendek yang enak didengar; jangan bacakan tanda baca/simbol.',
    starter_text: 'Halo Nawak, tolong ',
    icon: 'mic',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-ringkasan-audio',
    slug: 'nawak-ringkasan-audio',
    act_title: 'Ringkasan Siap Dibacakan',
    pill_label: 'Ringkasan Audio',
    surface: 'NGOBROL',
    category: 'summary',
    prompt_body:
      'Buat ringkasan yang nyaman dibacakan keras-keras: kalimat pendek alami bahasa Indonesia lisan, urutan logis, tanpa tabel/simbol/tanda baca yang akan terbaca aneh, angka dan singkatan ditulis sebagaimana diucapkan. Mulai dengan intisari, lalu poin penting, tutup dengan tindak lanjut. Hormati tempo yang diminta pengguna (santai/cepat) lewat panjang kalimat dan jeda alami.',
    starter_text: 'Ringkas untuk dibacakan: ',
    icon: 'volume-2',
    is_featured: false,
    is_custom: true,
  },
];

function supabaseHeaders(): Record<string, string> {
  return {
    apikey: serverConfig.supabaseServiceRoleKey,
    Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
    'Content-Type': 'application/json',
  };
}

function toPill(row: PromptTemplateRecord): DynamicSuggestionPill {
  return {
    id: row.id,
    label: row.pill_label,
    icon: row.icon || 'sparkles',
    surface: row.surface,
    starterText: row.starter_text || '',
  };
}

const seedById = new Map<string, PromptTemplateRecord>(
  CURATED_SEED_TEMPLATES.map((t) => [t.id, t])
);

const seedBySlug = new Map<string, PromptTemplateRecord>(
  CURATED_SEED_TEMPLATES.map((t) => [t.slug, t])
);

/**
 * Resolusi template dari slug yang sudah dipilih sebelumnya (mis. oleh
 * planner), agar pemilih template tidak dijalankan dua kali untuk satu
 * pesan. Slug tidak dikenal menghasilkan null, bukan template tebakan.
 */
export async function getPromptTemplateBySlug(
  slug: string
): Promise<PromptTemplateRecord | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(cleanSlug)) return null;

  const seedHit = seedBySlug.get(cleanSlug);
  if (seedHit) return seedHit;

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?slug=eq.${encodeURIComponent(cleanSlug)}` +
        `&limit=1` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows[0]) {
          return rows[0];
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function getSuggestionsBySurface(
  surface: PromptSurface,
  limit = 6
): Promise<DynamicSuggestionPill[]> {
  const safeLimit = Math.max(1, Math.min(8, limit));

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?surface=eq.${encodeURIComponent(surface)}` +
        `&is_featured=eq.true` +
        `&order=is_custom.desc,updated_at.desc` +
        `&limit=${safeLimit}` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map(toPill);
        }
      }
    } catch {
      // Fall back cleanly to curated local seeds if table is not yet migrated or unreachable
    }
  }

  return CURATED_SEED_TEMPLATES.filter((t) => t.surface === surface)
    .slice(0, safeLimit)
    .map(toPill);
}

export async function getPromptTemplateById(id: string): Promise<PromptTemplateRecord | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;

  const seedHit = seedById.get(cleanId);
  if (seedHit) return seedHit;

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?id=eq.${encodeURIComponent(cleanId)}` +
        `&limit=1` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows[0]) {
          return rows[0];
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function searchPromptTemplates(
  query: string,
  surface?: PromptSurface,
  limit = 5
): Promise<PromptTemplateRecord[]> {
  const q = query.trim().toLowerCase();
  const safeLimit = Math.max(1, Math.min(12, limit));

  if (serverConfig.supabaseEnabled && q.length >= 2) {
    try {
      const surfaceFilter = surface ? `&surface=eq.${encodeURIComponent(surface)}` : '';
      const encoded = encodeURIComponent(`*${q.replace(/[,()*]/g, '')}*`);
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?or=(act_title.ilike.${encoded},pill_label.ilike.${encoded},category.ilike.${encoded},prompt_body.ilike.${encoded})` +
        `${surfaceFilter}&order=is_featured.desc,updated_at.desc&limit=${safeLimit}` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows;
        }
      }
    } catch {
      // Fall back to local search
    }
  }

  return CURATED_SEED_TEMPLATES.filter((t) => {
    if (surface && t.surface !== surface) return false;
    if (!q) return true;
    return (
      t.act_title.toLowerCase().includes(q) ||
      t.pill_label.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.prompt_body.toLowerCase().includes(q)
    );
  }).slice(0, safeLimit);
}

export async function enrichSystemInstructionWithSuggestion(params: {
  suggestionId?: unknown;
  systemInstruction?: string;
  autoTemplate?: PromptTemplateRecord | null;
}): Promise<{ systemInstruction: string; appliedTemplateSlug: string | null }> {
  const base = (params.systemInstruction ?? '').trim();
  const rawId = typeof params.suggestionId === 'string' ? params.suggestionId.trim() : '';

  const tpl = rawId
    ? await getPromptTemplateById(rawId)
    : (params.autoTemplate ?? null);

  if (!tpl) {
    return { systemInstruction: base, appliedTemplateSlug: null };
  }

  const merged = base
    ? `${base}\n\n[Panduan kualitas tugas tambahan]:\n${tpl.prompt_body}`
    : tpl.prompt_body;
  return { systemInstruction: merged, appliedTemplateSlug: tpl.slug };
}
