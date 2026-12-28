// Registry skill server (harness tahap 6).
//
// Katalog 16 skill bawaan terdaftar di registry yang sama dengan tool:
// metadata ringkas (id, label, deskripsi, surface, intent, scope, kuota,
// permission) selalu terlihat, tetapi instruksi lengkap skill hanya
// dimuat dari template prompt saat skill dipilih eksplisit (@mention /
// skill aktif) — bukan semua skill di setiap prompt (skill on-demand).
// @mention yang ada tetap bekerja persis seperti sebelumnya; modul ini
// menjadi sumber kebenaran server untuk metadata + pemuatan instruksinya,
// selaras katalog klien web/src/data/skillRegistry.ts.

import { CURATED_SEED_TEMPLATES } from './promptEngine.ts';
import {
  evaluateToolPermission,
  REGISTERED_ROLES,
  type ToolPermissionContext,
  type ToolPermissionDecision,
} from './toolPermission.ts';

export interface SkillRegistryEntry {
  id: string;
  label: string;
  description: string;
  surface: 'ngobrol' | 'studio' | 'voice';
  reasoningIntent: string;
  defaultExecutionMode: string;
  templateSlug: string;
  /** Token @mention eksplisit bila ada, mis. BuatPrompt. */
  mention: string | null;
  scopes: string[];
  quotaKind: 'chat';
  quotaCost: number;
  status: 'aktif';
  readOnly: false;
  requiresApproval: false;
  /** Skill yang boleh terlihat aplikasi hub eksternal. */
  hubAllowed: boolean;
  custom: boolean;
}

type BuiltinSeed = Omit<
  SkillRegistryEntry,
  'quotaKind' | 'quotaCost' | 'status' | 'readOnly' | 'requiresApproval' | 'custom'
>;

const BUILTIN_SEEDS: BuiltinSeed[] = [
  { id: 'skill-nawak-clone', label: 'Nawak Clone', description: 'Panduan 11 aspek menganalisis, membangun ulang, mengetes, dan merilis aplikasi.', surface: 'studio', reasoningIntent: 'studio', defaultExecutionMode: 'nawak_clone_11_stage', templateSlug: 'nawak-clone-11-aspek', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-copywriter', label: 'Social & Brand Copywriter', description: 'Susun caption, pengumuman produk, dan variasi nada komunikasi.', surface: 'ngobrol', reasoningIntent: 'canvas', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-tulis-caption', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-bahasa-daerah-walikan', label: 'Bahasa Daerah & Walikan', description: 'Pahami Bahasa Walikan Malangan, Jawa, Sunda, Betawi, dan bahasa santai.', surface: 'ngobrol', reasoningIntent: 'chat', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-bahasa-daerah-walikan', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-doc-writer', label: 'Structured Document Drafter', description: 'Ubah catatan mentah menjadi proposal, memo, atau dokumen rapi.', surface: 'ngobrol', reasoningIntent: 'canvas', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-draf-dokumen', mention: null, scopes: ['chat'], hubAllowed: true },
  { id: 'skill-pdf-summary', label: 'PDF & File Summarizer', description: 'Ekstrak inti keputusan, risiko, dan tindak lanjut dari lampiran.', surface: 'ngobrol', reasoningIntent: 'pdf', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-rangkum-cepat', mention: null, scopes: ['chat'], hubAllowed: true },
  { id: 'skill-research', label: 'Topic & Market Explorer', description: 'Peta konsep cepat, perbandingan opsi, dan daftar pertanyaan riset.', surface: 'ngobrol', reasoningIntent: 'research', defaultExecutionMode: 'agentic_full', templateSlug: 'nawak-cek-fakta', mention: 'RisetWeb', scopes: ['research'], hubAllowed: true },
  { id: 'skill-image-concept', label: 'Poster & Visual Concept', description: 'Rancang arahan visual, palet warna, dan tata letak poster.', surface: 'ngobrol', reasoningIntent: 'image', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-konsep-poster', mention: 'BuatGambar', scopes: ['chat'], hubAllowed: false },
  { id: 'skill-task-planner', label: 'Daily Focus & Task Breakdown', description: 'Pecah target besar menjadi langkah harian yang realistis.', surface: 'ngobrol', reasoningIntent: 'task_plan', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-susun-todo', mention: 'RencanaTugas', scopes: ['chat'], hubAllowed: false },
  { id: 'skill-android-scaffold', label: 'Android Compose Scaffolder', description: 'Siapkan struktur layar Kotlin dan Jetpack Compose Material 3.', surface: 'studio', reasoningIntent: 'studio', defaultExecutionMode: 'agentic_full', templateSlug: 'nawak-android-compose', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-web-builder', label: 'Responsive Web Workspace', description: 'Bangun struktur web app, toko online, atau portofolio multi-file.', surface: 'studio', reasoningIntent: 'studio', defaultExecutionMode: 'agentic_full', templateSlug: 'nawak-buat-webapp', mention: 'StudioBuilder', scopes: ['chat'], hubAllowed: false },
  { id: 'skill-code-debug', label: 'Multi-File Bug Investigator', description: 'Telusuri akar masalah dan rencana perbaikan lintas file.', surface: 'studio', reasoningIntent: 'studio', defaultExecutionMode: 'agentic_full', templateSlug: 'nawak-audit-kode', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-data-matrix', label: 'Table & KPI Structurer', description: 'Rapikan data mentah menjadi ringkasan metrik dan tabel perbandingan.', surface: 'ngobrol', reasoningIntent: 'canvas', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-tabel-kpi', mention: null, scopes: ['chat'], hubAllowed: true },
  { id: 'skill-voice-command', label: 'Voice-to-Workflow Router', description: 'Mulai tugas lewat suara dan arahkan otomatis ke Ngobrol atau Studio.', surface: 'voice', reasoningIntent: 'chat', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-perintah-suara', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-read-aloud', label: 'Accessible Audio Summary', description: 'Bacakan ringkasan hasil kerja dengan kontrol jeda dan kecepatan.', surface: 'voice', reasoningIntent: 'summarize', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-ringkasan-audio', mention: null, scopes: ['chat'], hubAllowed: false },
  { id: 'skill-buat-prompt', label: 'Buat Prompt', description: 'Ubah tujuanmu menjadi prompt siap pakai yang jelas dan terstruktur.', surface: 'ngobrol', reasoningIntent: 'canvas', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-buat-prompt', mention: 'BuatPrompt', scopes: ['chat'], hubAllowed: false },
  { id: 'skill-karier-wawancara', label: 'Karier & Wawancara', description: 'Latihan wawancara satu pertanyaan sekali jalan, plus CV dan surat lamaran.', surface: 'voice', reasoningIntent: 'learning', defaultExecutionMode: 'fast_agent', templateSlug: 'nawak-karier-wawancara', mention: 'Wawancara', scopes: ['chat'], hubAllowed: false },
];

export const SKILL_REGISTRY: SkillRegistryEntry[] = BUILTIN_SEEDS.map((seed) => ({
  ...seed,
  quotaKind: 'chat',
  quotaCost: 1,
  status: 'aktif',
  readOnly: false,
  requiresApproval: false,
  custom: false,
}));

/** Metadata ringkas saja — tidak pernah memuat instruksi lengkap. */
export function listSkills(): SkillRegistryEntry[] {
  return SKILL_REGISTRY.map((entry) => ({ ...entry, scopes: [...entry.scopes] }));
}

export function getSkill(id: string): SkillRegistryEntry | null {
  return SKILL_REGISTRY.find((entry) => entry.id === id) ?? null;
}

/**
 * Permission efektif skill pada konteks pemanggil. User terdaftar di
 * app sendiri otomatis allow tanpa UI approval (0.13 tahap 4);
 * tanpa konteks terdaftar tetap ask, tamu dan hub eksternal ditolak
 * kecuali skill memang diizinkan hub dan scope-nya diberikan.
 */
export function evaluateSkillPermission(
  entry: SkillRegistryEntry,
  ctx: ToolPermissionContext = {}
): ToolPermissionDecision {
  if (ctx.surface === 'hub') {
    // Hub eksternal tidak ikut approval otomatis app sendiri.
    return entry.hubAllowed
      ? { toolId: entry.id, effect: 'ask', reason: 'Skill hub tetap wajib persetujuan di aplikasi pemanggil.' }
      : { toolId: entry.id, effect: 'deny', reason: 'Skill ini tidak diekspos ke aplikasi hub eksternal.' };
  }
  if (ctx.role === 'guest') {
    return { toolId: entry.id, effect: 'deny', reason: 'Skill tidak tersedia untuk tamu.' };
  }
  return evaluateToolPermission(
    { id: entry.id, status: 'terdaftar', readOnly: false, requiresApproval: false },
    ctx,
    [
      ...REGISTERED_ROLES.map((role) => ({
        action: entry.id,
        resource: { role },
        effect: 'allow' as const,
        reason: 'Skill disetujui otomatis untuk user terdaftar di app NawakAi, tanpa UI approval.',
      })),
      // Tier 0/1 via model tetap dibatasi, ditulis setelah allow.
      ...['instant_agent', 'fast_agent'].map((tier) => ({
        action: entry.id,
        resource: { tier },
        effect: 'deny' as const,
        reason: 'Skill tidak berjalan lewat model di Tier 0/1.',
      })),
    ]
  );
}

export function listSkillsWithPermission(
  ctx: ToolPermissionContext = {}
): Array<SkillRegistryEntry & { permission: ToolPermissionDecision }> {
  return listSkills().map((entry) => ({
    ...entry,
    permission: evaluateSkillPermission(entry, ctx),
  }));
}

/** Subset skill untuk hub: hanya yang diizinkan dan scope-nya diberikan. */
export function listHubSkills(grantedScopes: string[]): SkillRegistryEntry[] {
  return listSkills().filter(
    (entry) => entry.hubAllowed && entry.scopes.some((scope) => grantedScopes.includes(scope))
  );
}

/**
 * Blok metadata untuk model: daftar skill terlihat tanpa instruksi
 * lengkapnya, agar model tahu pilihan tanpa membakar token semua skill.
 */
export function buildSkillMetadataBlock(): string {
  const lines = SKILL_REGISTRY.map(
    (entry) => `- ${entry.id} (${entry.label}): ${entry.description}`
  );
  return ['Skill NawakAi yang tersedia (instruksi lengkap hanya dimuat saat dipilih):', ...lines].join('\n');
}

export interface SelectedSkill {
  entry: SkillRegistryEntry;
  /** Instruksi lengkap, hanya untuk skill yang dipilih ini. */
  instruction: string;
  selectedBy: 'mention' | 'active';
}

/**
 * Selesaikan skill terpilih dari @mention eksplisit atau skill aktif,
 * lalu muat instruksi lengkapnya saja. Tanpa pemilihan, null — tidak ada
 * instruksi skill yang ikut prompt.
 */
export function resolveSelectedSkill(params: {
  prompt?: string;
  activeSkillId?: string | null;
}): SelectedSkill | null {
  const prompt = params.prompt ?? '';
  let entry: SkillRegistryEntry | null = null;
  let selectedBy: SelectedSkill['selectedBy'] = 'mention';
  for (const candidate of SKILL_REGISTRY) {
    if (candidate.mention && new RegExp(`@${candidate.mention}\\b`, 'i').test(prompt)) {
      entry = candidate;
      break;
    }
  }
  if (!entry && params.activeSkillId) {
    entry = getSkill(params.activeSkillId);
    selectedBy = 'active';
  }
  if (!entry) return null;
  const template = CURATED_SEED_TEMPLATES.find((t) => t.slug === entry!.templateSlug);
  if (!template) return null;
  return { entry, instruction: template.prompt_body, selectedBy };
}

const MAX_CUSTOM_INSTRUCTION_CHARS = 2000;
const RESERVED_HANDLES = new Set(
  SKILL_REGISTRY.flatMap((entry) => [
    entry.id.toLowerCase(),
    ...(entry.mention ? [entry.mention.toLowerCase()] : []),
  ])
);

export interface CustomSkillInput {
  id?: string;
  name?: string;
  handle?: string;
  promptInstruction?: string;
}

/**
 * Daftarkan skill kustom pengguna ke bentuk registry yang sama, dengan
 * sanitasi: id/handle tidak boleh menimpa skill bawaan, instruksi
 * dibatasi, scope dikunci chat dan permission ask — skill kustom tidak
 * bisa membuka tool berdampak tanpa permission.
 */
export function registerCustomSkill(
  input: CustomSkillInput
): { ok: true; entry: SkillRegistryEntry; instruction: string } | { ok: false; reason: string } {
  const handle = (input.handle ?? '').trim().replace(/^@/, '');
  const id = (input.id ?? (handle ? `custom-skill-${handle.toLowerCase()}` : '')).trim();
  const name = (input.name ?? '').trim().slice(0, 80);
  const instruction = (input.promptInstruction ?? '').trim().slice(0, MAX_CUSTOM_INSTRUCTION_CHARS);
  if (!id || !name || !instruction) {
    return { ok: false, reason: 'Skill kustom wajib punya id/handle, nama, dan instruksi.' };
  }
  if (!/^[a-z0-9][a-z0-9_-]{1,79}$/i.test(id) || (handle && !/^[a-z0-9_]{2,40}$/i.test(handle))) {
    return { ok: false, reason: 'Id/handle skill kustom tidak valid.' };
  }
  if (RESERVED_HANDLES.has(id.toLowerCase()) || (handle && RESERVED_HANDLES.has(handle.toLowerCase()))) {
    return { ok: false, reason: 'Id/handle itu milik skill bawaan NawakAi dan tidak bisa ditimpa.' };
  }
  return {
    ok: true,
    instruction,
    entry: {
      id,
      label: name,
      description: 'Skill kustom buatan pengguna.',
      surface: 'ngobrol',
      reasoningIntent: 'chat',
      defaultExecutionMode: 'fast_agent',
      templateSlug: '',
      mention: handle || null,
      scopes: ['chat'],
      quotaKind: 'chat',
      quotaCost: 1,
      status: 'aktif',
      readOnly: false,
      requiresApproval: false,
      hubAllowed: false,
      custom: true,
    },
  };
}
