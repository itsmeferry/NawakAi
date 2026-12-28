// Skema dan format error Hub v1 (fase 0 chat, fase 1b research).
// Satu format error untuk semua permukaan hub; pesan tidak pernah
// membocorkan provider, model, atau isi environment.

export type HubErrorCode =
  | 'UNAUTHENTICATED'
  | 'SIGNATURE_INVALID'
  | 'REPLAY_DETECTED'
  | 'SCOPE_NOT_GRANTED'
  | 'TENANT_MISMATCH'
  | 'VALIDATION_ERROR'
  | 'CONTEXT_TOO_BROAD'
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'FEATURE_NOT_ENABLED'
  | 'PROVIDER_UNAVAILABLE'
  | 'IDEMPOTENCY_CONFLICT'
  | 'DOCUMENT_UNREADABLE';

export class HubError extends Error {
  status: number;
  code: HubErrorCode;
  retryAfterSec?: number;
  constructor(status: number, code: HubErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

export function hubErrorBody(err: HubError, requestId: string) {
  return {
    error: {
      code: err.code,
      message: err.message,
      request_id: requestId,
      ...(err.retryAfterSec !== undefined ? { retry_after_sec: err.retryAfterSec } : {}),
    },
  };
}

export interface HubChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface HubChatRequest {
  app_id: string;
  tenant_id: string;
  user: { id: string; role: string; display_name?: string };
  session_id?: string;
  surface?: string;
  skill?: string;
  route?: { tier?: 'auto' | 1 | 2 | 3 };
  messages: HubChatMessage[];
  context?: { kind: 'none' | 'aggregate' | 'selected_records'; data?: unknown };
  tools?: unknown[];
  allowed_actions?: string[];
  locale?: string;
}

const SENSITIVE_KEY_RE =
  /(^|_)(nik|no_?ktp|ktp|tanggal_?lahir|tgl_?lahir|date_?of_?birth|dob|alamat(_?lengkap)?|address|no_?hp|nomor_?hp|phone|telepon|whatsapp|no_?kk|nomor_?kk)($|_)/i;
// NIK 16 digit berurutan dan nomor HP Indonesia di dalam nilai string.
const SENSITIVE_VALUE_RE = /(\b\d{16}\b)|((?:\+62|62|0)8\d{7,12}\b)/;
// selected_records hanya boleh pseudonim: nama orang/KK dan anggota
// keluarga tidak pernah ikut ke master (klien mengisi nama lokal).
const SELECTED_RECORDS_SENSITIVE_KEY_RE =
  /(^|_)(nama|name|kepala_?keluarga|anggota|members?|residents?|warga)($|_)/i;

function scanSensitive(value: unknown, depth: number, selectedRecords = false): boolean {
  if (depth > 6 || value === null || value === undefined) return false;
  if (typeof value === 'string') return SENSITIVE_VALUE_RE.test(value);
  if (Array.isArray(value)) return value.some((v) => scanSensitive(v, depth + 1, selectedRecords));
  if (typeof value === 'object') {
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(key)) return true;
      if (selectedRecords && SELECTED_RECORDS_SENSITIVE_KEY_RE.test(key)) return true;
      if (scanSensitive(v, depth + 1, selectedRecords)) return true;
    }
  }
  return false;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function reqString(v: unknown, field: string, max = 200): string {
  if (typeof v !== 'string' || !v.trim() || v.length > max) {
    throw new HubError(422, 'VALIDATION_ERROR', `Field ${field} wajib berupa teks tidak kosong.`);
  }
  return v.trim();
}

export function parseHubChatRequest(raw: unknown): HubChatRequest {
  if (!isRecord(raw)) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Body harus berupa objek JSON.');
  }
  const app_id = reqString(raw.app_id, 'app_id', 64);
  const tenant_id = reqString(raw.tenant_id, 'tenant_id', 64);
  if (!isRecord(raw.user)) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Field user wajib ada.');
  }
  const user = {
    id: reqString(raw.user.id, 'user.id', 128),
    role: reqString(raw.user.role, 'user.role', 64),
    ...(typeof raw.user.display_name === 'string' && raw.user.display_name.trim()
      ? { display_name: raw.user.display_name.trim().slice(0, 80) }
      : {}),
  };
  if (!Array.isArray(raw.messages) || raw.messages.length === 0 || raw.messages.length > 40) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Field messages wajib berisi 1-40 pesan.');
  }
  const messages: HubChatMessage[] = raw.messages.map((m, i) => {
    if (!isRecord(m) || (m.role !== 'user' && m.role !== 'assistant')) {
      throw new HubError(422, 'VALIDATION_ERROR', `messages[${i}].role harus user atau assistant.`);
    }
    return { role: m.role, content: reqString(m.content, `messages[${i}].content`, 12000) };
  });
  if (!messages.some((m) => m.role === 'user')) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Minimal satu pesan user diperlukan.');
  }

  let route: HubChatRequest['route'];
  if (raw.route !== undefined) {
    if (!isRecord(raw.route)) throw new HubError(422, 'VALIDATION_ERROR', 'Field route tidak valid.');
    const tier = raw.route.tier ?? 'auto';
    if (tier !== 'auto' && tier !== 1 && tier !== 2 && tier !== 3) {
      throw new HubError(422, 'VALIDATION_ERROR', 'route.tier harus auto, 1, 2, atau 3.');
    }
    route = { tier };
  }

  let context: HubChatRequest['context'];
  if (raw.context !== undefined) {
    if (!isRecord(raw.context)) throw new HubError(422, 'VALIDATION_ERROR', 'Field context tidak valid.');
    const kind = raw.context.kind ?? 'none';
    if (kind !== 'none' && kind !== 'aggregate' && kind !== 'selected_records') {
      throw new HubError(
        422,
        'CONTEXT_TOO_BROAD',
        'context.kind hanya boleh none, aggregate, atau selected_records.'
      );
    }
    const data = raw.context.data;
    if (kind === 'selected_records') {
      if (!Array.isArray(data) || data.length > 50) {
        throw new HubError(422, 'CONTEXT_TOO_BROAD', 'selected_records maksimal 50 record.');
      }
    }
    if (kind !== 'none' && scanSensitive(data, 0, kind === 'selected_records')) {
      throw new HubError(
        422,
        'CONTEXT_TOO_BROAD',
        'Konteks memuat field sensitif (nama/NIK/tanggal lahir/alamat lengkap/nomor HP). Kirim agregat atau potongan termasking saja.'
      );
    }
    context = { kind, ...(kind === 'none' ? {} : { data }) };
  }

  if (raw.tools !== undefined && !Array.isArray(raw.tools)) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Field tools harus berupa array.');
  }
  // allowed_actions fase 3a: hanya string pendek; tipe tak dikenal
  // dibuang di sanitizeAllowedActions, bukan ditolak, agar injeksi
  // tipe aksi lain tidak pernah menjadi usulan.
  let allowed_actions: string[] | undefined;
  if (raw.allowed_actions !== undefined) {
    if (!Array.isArray(raw.allowed_actions) || raw.allowed_actions.length > 10) {
      throw new HubError(422, 'VALIDATION_ERROR', 'Field allowed_actions harus array maksimal 10 item.');
    }
    allowed_actions = raw.allowed_actions
      .filter((a): a is string => typeof a === 'string' && a.length <= 64)
      .map((a) => a.trim());
  }

  return {
    app_id,
    tenant_id,
    user,
    ...(typeof raw.session_id === 'string' && raw.session_id.trim()
      ? { session_id: raw.session_id.trim().slice(0, 128) }
      : {}),
    ...(typeof raw.surface === 'string' && raw.surface.trim()
      ? { surface: raw.surface.trim().slice(0, 64) }
      : {}),
    ...(typeof raw.skill === 'string' && raw.skill.trim()
      ? { skill: raw.skill.trim().slice(0, 64) }
      : {}),
    ...(route ? { route } : {}),
    messages,
    ...(context ? { context } : {}),
    ...(Array.isArray(raw.tools) ? { tools: raw.tools } : {}),
    ...(allowed_actions ? { allowed_actions } : {}),
    ...(typeof raw.locale === 'string' && raw.locale.trim()
      ? { locale: raw.locale.trim().slice(0, 16) }
      : {}),
  };
}

export interface HubResearchRequest {
  app_id: string;
  tenant_id: string;
  user: { id: string; role: string; display_name?: string };
  session_id?: string;
  surface?: string;
  skill?: string;
  query: string;
  locale?: string;
}

// Riset hub hanya membawa query, TANPA konteks aplikasi: query
// dikirim ke penyedia pencarian, jadi field sensitif dan konteks
// data warga tidak boleh ikut.
export function parseHubResearchRequest(raw: unknown): HubResearchRequest {
  if (!isRecord(raw)) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Body harus berupa objek JSON.');
  }
  const app_id = reqString(raw.app_id, 'app_id', 64);
  const tenant_id = reqString(raw.tenant_id, 'tenant_id', 64);
  if (!isRecord(raw.user)) {
    throw new HubError(422, 'VALIDATION_ERROR', 'Field user wajib ada.');
  }
  const user = {
    id: reqString(raw.user.id, 'user.id', 128),
    role: reqString(raw.user.role, 'user.role', 64),
    ...(typeof raw.user.display_name === 'string' && raw.user.display_name.trim()
      ? { display_name: raw.user.display_name.trim().slice(0, 80) }
      : {}),
  };
  const query = reqString(raw.query, 'query', 2000);
  if (raw.surface !== undefined && raw.surface !== 'research') {
    throw new HubError(422, 'VALIDATION_ERROR', 'Field surface harus research.');
  }
  if (raw.skill !== undefined && raw.skill !== 'riset-web') {
    throw new HubError(422, 'VALIDATION_ERROR', 'Skill research hanya riset-web.');
  }
  if (raw.context !== undefined) {
    const kind = isRecord(raw.context) ? raw.context.kind ?? 'none' : 'invalid';
    if (kind !== 'none') {
      throw new HubError(
        422,
        'CONTEXT_TOO_BROAD',
        'Riset hub tidak menerima konteks aplikasi; kirim query saja tanpa data warga.'
      );
    }
  }
  if (scanSensitive(raw, 0)) {
    throw new HubError(
      422,
      'CONTEXT_TOO_BROAD',
      'Query memuat field sensitif (NIK/nomor HP dan sejenisnya). Jangan masukkan data pribadi ke riset web.'
    );
  }
  return {
    app_id,
    tenant_id,
    user,
    ...(typeof raw.session_id === 'string' && raw.session_id.trim()
      ? { session_id: raw.session_id.trim().slice(0, 128) }
      : {}),
    surface: 'research',
    skill: 'riset-web',
    query,
    ...(typeof raw.locale === 'string' && raw.locale.trim()
      ? { locale: raw.locale.trim().slice(0, 16) }
      : {}),
  };
}
