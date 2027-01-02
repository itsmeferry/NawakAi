// Permission per tool server (harness tahap 4, approval otomatis
// 0.13 tahap 4).
//
// Setiap tool registry dievaluasi sebelum executor jalan dengan aturan
// terurut action (id tool) + resource (konteks tier/role/tenant/
// surface) + effect allow/ask/deny; aturan terakhir yang cocok menang.
// Keputusan Ferry 2026-12-28: tool aman di app NawakAi sendiri untuk
// user terdaftar otomatis allow tanpa UI approval tambahan dan tanpa
// mengubah UI sama sekali. Default tanpa konteks terdaftar tetap ask,
// tool baca-saja allow, tool blueprint deny.
//
// Urutan eksekusi satu pintu di executeTool registry:
// permission -> validasi skema -> status executor -> guardCost/kuota
// -> executor. Tool deny juga tidak ditawarkan ke model di loop tool
// Tier 3 (disaring sebelum model melihatnya).

export type ToolPermissionEffect = 'allow' | 'ask' | 'deny';

/** Subjek minimal yang dinilai; dipenuhi ToolDefinition registry. */
export interface ToolPermissionSubject {
  id: string;
  status: 'aktif' | 'terdaftar' | 'blueprint';
  readOnly: boolean;
  requiresApproval: boolean;
}

export interface ToolPermissionContext {
  /** Tier NawakAgent, mis. instant_agent/fast_agent/thinking_agent/agentic_full. */
  tier?: string;
  /** Role pemanggil, mis. user/developer/guest atau role tenant hub. */
  role?: string;
  /** Tenant hub (mis. RT17/RT15) bila pemanggil aplikasi eksternal. */
  tenantId?: string;
  /** Surface pemanggil, mis. Ngobrol/Studio/Voice/hub. */
  surface?: string;
}

export interface ToolPermissionRule {
  /** Id tool persis, atau '*' untuk semua tool. */
  action: string;
  /** Pencocok konteks; field yang tidak diisi cocok untuk semua nilai. */
  resource?: Partial<Record<keyof ToolPermissionContext, string>>;
  effect: ToolPermissionEffect;
  reason: string;
}

export interface ToolPermissionDecision {
  toolId: string;
  effect: ToolPermissionEffect;
  reason: string;
}

const BERDAMPAK = ['buat-gambar', 'buat-dokumen', 'suara-tts', 'skill-mention', 'buat-video', 'studio-apply-patch', 'studio-build'];
// Tool aman yang disetujui otomatis untuk user terdaftar di app sendiri.
export const AUTO_APPROVED_TOOLS = ['buat-gambar', 'buat-dokumen', 'suara-tts', 'skill-mention'];
// Role akun terdaftar NawakAi (member = akun email, user/developer =
// konteks internal lama); tamu ('guest') tidak termasuk.
export const REGISTERED_ROLES = ['member', 'user', 'developer'];
// Fase 3a: satu-satunya aksi hub yang dibuka, sebagai usulan ask.
const HUB_ACTION_TOOLS = ['hub-create-event', 'hub-record-cash-tx'];

/**
 * Aturan bawaan di atas default dasar. Urutan penting: aturan terakhir
 * yang cocok menang, jadi pengecualian spesifik ditulis setelah aturan
 * umum yang ditimpanya.
 */
export const DEFAULT_TOOL_PERMISSION_RULES: ToolPermissionRule[] = [
  // Approval otomatis: user terdaftar di app sendiri langsung allow
  // untuk tool aman, tanpa UI Setujui/Tolak. Aturan deny tamu, Tier
  // 0/1, dan hub di bawah ditulis setelahnya agar tetap menang.
  ...AUTO_APPROVED_TOOLS.flatMap((action): ToolPermissionRule[] =>
    REGISTERED_ROLES.map((role) => ({
      action,
      resource: { role },
      effect: 'allow' as const,
      reason: 'Disetujui otomatis untuk user terdaftar di app NawakAi, tanpa UI approval.',
    }))
  ),
  // Tamu hanya boleh tool baca-saja.
  ...BERDAMPAK.map(
    (action): ToolPermissionRule => ({
      action,
      resource: { role: 'guest' },
      effect: 'deny',
      reason: 'Tool berdampak tidak tersedia untuk tamu.',
    })
  ),
  // Tier 0/1 tidak menjalankan tool berdampak lewat model; riset tetap
  // jalur deterministik lama di tier tersebut.
  ...BERDAMPAK.flatMap((action): ToolPermissionRule[] =>
    ['instant_agent', 'fast_agent'].map((tier) => ({
      action,
      resource: { tier },
      effect: 'deny' as const,
      reason: 'Tool berdampak tidak berjalan lewat model di Tier 0/1.',
    }))
  ),
  // Hub aplikasi eksternal: fondasi fase 3. Sampai aksi berdampak
  // disetujui per tenant, tool berdampak ditolak dari hub; riset
  // baca-saja tetap mengikuti scope hub yang sudah live.
  ...BERDAMPAK.map(
    (action): ToolPermissionRule => ({
      action,
      resource: { surface: 'hub' },
      effect: 'deny',
      reason: 'Aksi berdampak dari hub belum dibuka (menunggu fase aksi disetujui).',
    })
  ),
  // Pengecualian sempit fase 3a/3b: create_event dan record_cash_tx dari hub hanya sebagai
  // usulan ask; eksekusi sisi aplikasi pemanggil setelah persetujuan.
  ...HUB_ACTION_TOOLS.map(
    (action): ToolPermissionRule => ({
      action,
      resource: { surface: 'hub' },
      effect: 'ask',
      reason: 'Usulan aksi hub wajib persetujuan pengguna di aplikasi pemanggil sebelum dieksekusi.',
    })
  ),
  // Pengecualian sempit fase 4: sapaan suara hub (greeting terstruktur,
  // scope tts, charge cache-aware) boleh dari hub; TTS teks bebas dan
  // tool berdampak lain tetap deny dari hub di atas.
  {
    action: 'suara-tts',
    resource: { surface: 'hub' },
    effect: 'allow',
    reason: 'Sapaan suara hub terstruktur dengan scope tts; bukan TTS teks bebas.',
  },
  {
    action: 'suara-tts',
    resource: { role: 'guest' },
    effect: 'deny',
    reason: 'Sapaan suara hub tidak tersedia untuk tamu.',
  },
  ...HUB_ACTION_TOOLS.map(
    (action): ToolPermissionRule => ({
      action,
      resource: { role: 'guest' },
      effect: 'deny',
      reason: 'Usulan aksi hub tidak tersedia untuk tamu.',
    })
  ),
];

/** Default dasar sebelum aturan: baca-saja allow, berdampak ask, blueprint deny. */
export function baseToolPermissionEffect(tool: ToolPermissionSubject): ToolPermissionDecision {
  if (tool.status === 'blueprint') {
    return { toolId: tool.id, effect: 'deny', reason: 'Tool masih blueprint dan belum bisa dieksekusi.' };
  }
  if (tool.readOnly) {
    return { toolId: tool.id, effect: 'allow', reason: 'Tool baca-saja, tidak mengubah data pengguna.' };
  }
  return {
    toolId: tool.id,
    effect: 'ask',
    reason: 'Tool berdampak dan wajib persetujuan pengguna sebelum dieksekusi.',
  };
}

function ruleMatches(
  rule: ToolPermissionRule,
  tool: ToolPermissionSubject,
  ctx: ToolPermissionContext
): boolean {
  if (rule.action !== '*' && rule.action !== tool.id) return false;
  for (const [field, expected] of Object.entries(rule.resource ?? {})) {
    if (expected === '*') continue;
    if (ctx[field as keyof ToolPermissionContext] !== expected) return false;
  }
  return true;
}

/**
 * Evaluasi permission satu tool pada konteks pemanggil. Aturan terakhir
 * yang cocok menang; tanpa aturan yang cocok berlaku default dasar.
 */
export function evaluateToolPermission(
  tool: ToolPermissionSubject,
  ctx: ToolPermissionContext = {},
  rules: ToolPermissionRule[] = DEFAULT_TOOL_PERMISSION_RULES
): ToolPermissionDecision {
  let decision = baseToolPermissionEffect(tool);
  for (const rule of rules) {
    if (ruleMatches(rule, tool, ctx)) {
      decision = { toolId: tool.id, effect: rule.effect, reason: rule.reason };
    }
  }
  // Blueprint tidak bisa dibuka aturan konteks mana pun: executor-nya
  // memang belum ada.
  if (tool.status === 'blueprint' && decision.effect !== 'deny') {
    return baseToolPermissionEffect(tool);
  }
  return decision;
}

/** Tool hanya ditawarkan ke model bila permission-nya bukan deny. */
export function isToolOfferable(
  tool: ToolPermissionSubject,
  ctx: ToolPermissionContext = {},
  rules: ToolPermissionRule[] = DEFAULT_TOOL_PERMISSION_RULES
): boolean {
  return evaluateToolPermission(tool, ctx, rules).effect !== 'deny';
}
