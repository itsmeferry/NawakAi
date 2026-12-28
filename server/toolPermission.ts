// Permission per tool server (harness tahap 4).
//
// Setiap tool registry dievaluasi sebelum executor jalan dengan aturan
// terurut action (id tool) + resource (konteks tier/role/tenant/
// surface) + effect allow/ask/deny; aturan terakhir yang cocok menang.
// Default aman, tidak permissive: tool baca-saja allow, tool berdampak
// ask (berhenti menunggu persetujuan pengguna), tool blueprint deny.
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

const BERDAMPAK = ['buat-gambar', 'buat-dokumen', 'suara-tts', 'skill-mention', 'buat-video'];
// Fase 3a: satu-satunya aksi hub yang dibuka, sebagai usulan ask.
const HUB_ACTION_TOOLS = ['hub-create-event', 'hub-record-cash-tx'];

/**
 * Aturan bawaan di atas default dasar. Urutan penting: aturan terakhir
 * yang cocok menang, jadi pengecualian spesifik ditulis setelah aturan
 * umum yang ditimpanya.
 */
export const DEFAULT_TOOL_PERMISSION_RULES: ToolPermissionRule[] = [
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
      reason: 'Tool berdampak hanya berjalan di Tier 2/3 dengan persetujuan.',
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
