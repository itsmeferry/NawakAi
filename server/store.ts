import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import type { SharedConversationRecord } from './shareService.ts';

export type UserRole = 'member' | 'guest' | 'admin';

export interface DbUser {
  id: string;
  email: string | null;
  password_hash: string | null;
  display_name: string;
  role: UserRole;
  is_guest: boolean;
  preferred_language: string;
  created_at: string;
  updated_at: string;
}

export interface DbSession {
  id: string;
  user_id: string;
  refresh_token_hash: string;
  device_label: string;
  user_agent?: string | null;
  ip_address?: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

export interface DbConversation {
  id: string;
  user_id: string;
  title: string;
  preview_text: string;
  origin_surface: 'Ngobrol' | 'Voice' | 'Home';
  pinned: boolean;
  archived: boolean;
  linked_task_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tool_mode: string | null;
  workflow: string | null;
  combo_tier: string | null;
  route_source: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DbProject {
  id: string;
  user_id: string;
  name: string;
  type: 'android' | 'web' | 'game' | 'code' | 'import';
  goal: string;
  template: string;
  status: 'Draft' | 'In progress' | 'Needs review' | 'Build ready';
  plan_steps: string[];
  files: Array<{ path: string; language: string; content: string }>;
  logs: string[];
  build_state: 'idle' | 'building' | 'ready';
  linked_task_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbAttachment {
  id: string;
  user_id: string;
  conversation_id: string | null;
  storage_provider: 'supabase' | 's3' | 'r2' | 'local';
  storage_key: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  kind: 'upload' | 'pdf' | 'docx' | 'csv' | 'xlsx' | 'image' | 'video' | 'code' | 'other';
  sha256_hash: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type JobStatus = 'queued' | 'running' | 'validating' | 'completed' | 'failed' | 'cancelled';
export type JobType = 'chat' | 'document' | 'image' | 'video' | 'research' | 'studio_build';

export interface DbJob {
  id: string;
  user_id: string;
  idempotency_key: string;
  type: JobType;
  title: string;
  prompt: string;
  origin_surface: 'Voice' | 'Ngobrol' | 'Studio';
  status: JobStatus;
  progress: number;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error_message: string | null;
  attempts: number;
  max_attempts: number;
  conversation_id: string | null;
  project_id: string | null;
  artifact_id: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbUsageQuota {
  user_id: string;
  period_date: string;
  chat_count: number;
  document_count: number;
  image_count: number;
  video_count: number;
  research_count: number;
  upload_bytes: number;
  updated_at: string;
}

export interface DbAuditLog {
  id: string;
  user_id: string | null;
  job_id: string | null;
  operation: string;
  route_source: string;
  model_name: string | null;
  latency_ms: number | null;
  status: 'ok' | 'fallback' | 'error';
  error_code: string | null;
  template_slug?: string | null;
  created_at: string;
}

// OPT-IN MEMORY (migration 005). user_id is the BFF auth subject (text, no FK
// to users: the subject may come from an external identity provider).
export type MemoryCategory = 'preference' | 'project' | 'fact' | 'workflow';

export interface DbMemoryConsent {
  user_id: string;
  enabled: boolean;
  updated_at: string;
  // Fase 2 scheduler (migration 009); optional agar baris lama tetap valid.
  last_consolidated_at?: string | null;
}

export interface DbMemoryItem {
  id: string;
  user_id: string;
  content: string;
  category: MemoryCategory;
  created_at: string;
  updated_at: string;
  // Fase 1 consolidation (migration 008); optional agar baris lama tetap valid.
  kind?: 'episodic' | 'semantic' | 'procedural' | null;
  confidence?: number | null;
  source_count?: number | null;
  expires_at?: string | null;
}

// Where a memory read/write actually landed. 'memory' means in-process only
// (Supabase not configured, or the Supabase call failed — e.g. migration 005
// not applied yet) and must be reported honestly to callers: data held only
// in process memory does not survive a restart.
export type MemoryStorageMode = 'supabase' | 'memory';

export interface MemoryStoredResult<T> {
  value: T;
  storage: MemoryStorageMode;
}

const nowIso = () => new Date().toISOString();
const todayDate = () => new Date().toISOString().slice(0, 10);

async function supabaseRest<T>(
  tablePath: string,
  init: RequestInit = {}
): Promise<T | null> {
  if (!serverConfig.supabaseEnabled) return null;
  const headers: Record<string, string> = {
    apikey: serverConfig.supabaseServiceRoleKey,
    Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...(init.headers as Record<string, string> | undefined),
  };
  const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${tablePath}`, {
    ...init,
    headers,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase REST ${res.status}: ${errText.slice(0, 200)}`);
  }
  if (res.status === 204) return null;
  return (await res.json()) as T;
}

// In-memory store (used automatically in preview/dev or when Supabase env is not set)
const mem = {
  users: new Map<string, DbUser>(),
  sessions: new Map<string, DbSession>(),
  conversations: new Map<string, DbConversation>(),
  messages: new Map<string, DbMessage>(),
  projects: new Map<string, DbProject>(),
  attachments: new Map<string, DbAttachment>(),
  jobs: new Map<string, DbJob>(),
  quotas: new Map<string, DbUsageQuota>(),
  auditLogs: [] as DbAuditLog[],
  sharedConversations: new Map<string, SharedConversationRecord>(),
  memoryConsent: new Map<string, DbMemoryConsent>(),
  memoryItems: new Map<string, DbMemoryItem>(),
};

export const dataStore = {
  mode: () => (serverConfig.supabaseEnabled ? 'supabase' : 'memory') as 'supabase' | 'memory',

  // USERS
  async findUserByEmail(email: string): Promise<DbUser | null> {
    const norm = email.trim().toLowerCase();
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbUser[]>(
          `users?email=eq.${encodeURIComponent(norm)}&limit=1`
        );
        return rows?.[0] ?? null;
      } catch (err) {
        console.warn('[store] supabase findUserByEmail fallback:', (err as Error).message);
      }
    }
    for (const u of mem.users.values()) {
      if (u.email?.toLowerCase() === norm) return u;
    }
    return null;
  },

  async findUserById(id: string): Promise<DbUser | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbUser[]>(`users?id=eq.${encodeURIComponent(id)}&limit=1`);
        return rows?.[0] ?? null;
      } catch (err) {
        console.warn('[store] supabase findUserById fallback:', (err as Error).message);
      }
    }
    return mem.users.get(id) ?? null;
  },

  async createUser(input: {
    email: string | null;
    password_hash: string | null;
    display_name: string;
    role: UserRole;
    is_guest: boolean;
    preferred_language?: string;
  }): Promise<DbUser> {
    const ts = nowIso();
    const user: DbUser = {
      id: crypto.randomUUID(),
      email: input.email ? input.email.trim().toLowerCase() : null,
      password_hash: input.password_hash,
      display_name: input.display_name.trim() || 'Pengguna NawakAi',
      role: input.role,
      is_guest: input.is_guest,
      preferred_language: input.preferred_language || 'id',
      created_at: ts,
      updated_at: ts,
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbUser[]>('users', {
          method: 'POST',
          body: JSON.stringify(user),
        });
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase createUser fallback:', (err as Error).message);
      }
    }
    mem.users.set(user.id, user);
    return user;
  },

  async updateUserDisplayName(userId: string, displayName: string): Promise<DbUser | null> {
    const updated_at = nowIso();
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbUser[]>(
          `users?id=eq.${encodeURIComponent(userId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ display_name: displayName, updated_at }),
          }
        );
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase updateUser fallback:', (err as Error).message);
      }
    }
    const existing = mem.users.get(userId);
    if (!existing) return null;
    const next = { ...existing, display_name: displayName, updated_at };
    mem.users.set(userId, next);
    return next;
  },

  // SESSIONS
  async createSession(input: Omit<DbSession, 'id' | 'created_at' | 'revoked_at'>): Promise<DbSession> {
    const session: DbSession = {
      id: crypto.randomUUID(),
      ...input,
      revoked_at: null,
      created_at: nowIso(),
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbSession[]>('sessions', {
          method: 'POST',
          body: JSON.stringify(session),
        });
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase createSession fallback:', (err as Error).message);
      }
    }
    mem.sessions.set(session.id, session);
    return session;
  },

  async findSessionByTokenHash(hash: string): Promise<DbSession | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbSession[]>(
          `sessions?refresh_token_hash=eq.${encodeURIComponent(hash)}&limit=1`
        );
        return rows?.[0] ?? null;
      } catch (err) {
        console.warn('[store] supabase findSession fallback:', (err as Error).message);
      }
    }
    for (const s of mem.sessions.values()) {
      if (s.refresh_token_hash === hash) return s;
    }
    return null;
  },

  async revokeSession(sessionId: string): Promise<void> {
    const revoked_at = nowIso();
    if (serverConfig.supabaseEnabled) {
      try {
        await supabaseRest(`sessions?id=eq.${encodeURIComponent(sessionId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ revoked_at }),
        });
        return;
      } catch (err) {
        console.warn('[store] supabase revokeSession fallback:', (err as Error).message);
      }
    }
    const existing = mem.sessions.get(sessionId);
    if (existing) mem.sessions.set(sessionId, { ...existing, revoked_at });
  },

  // CONVERSATIONS
  async listConversations(userId: string): Promise<DbConversation[]> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbConversation[]>(
          `conversations?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc`
        );
        if (rows) return rows;
      } catch (err) {
        console.warn('[store] supabase listConversations fallback:', (err as Error).message);
      }
    }
    return Array.from(mem.conversations.values())
      .filter((c) => c.user_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async upsertConversation(conv: Omit<DbConversation, 'created_at' | 'updated_at'> & Partial<Pick<DbConversation, 'created_at' | 'updated_at'>>): Promise<DbConversation> {
    const ts = nowIso();
    const record: DbConversation = {
      ...conv,
      created_at: conv.created_at || ts,
      updated_at: ts,
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbConversation[]>('conversations', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(record),
        });
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase upsertConversation fallback:', (err as Error).message);
      }
    }
    mem.conversations.set(record.id, record);
    return record;
  },

  async patchConversation(userId: string, id: string, patch: Partial<Pick<DbConversation, 'title' | 'preview_text' | 'pinned' | 'archived' | 'linked_task_id'>>): Promise<DbConversation | null> {
    const updated_at = nowIso();
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbConversation[]>(
          `conversations?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
          { method: 'PATCH', body: JSON.stringify({ ...patch, updated_at }) }
        );
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase patchConversation fallback:', (err as Error).message);
      }
    }
    const existing = mem.conversations.get(id);
    if (!existing || existing.user_id !== userId) return null;
    const next = { ...existing, ...patch, updated_at };
    mem.conversations.set(id, next);
    return next;
  },

  async deleteConversation(userId: string, id: string): Promise<boolean> {
    if (serverConfig.supabaseEnabled) {
      try {
        await supabaseRest(
          `conversations?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
          { method: 'DELETE' }
        );
        return true;
      } catch (err) {
        console.warn('[store] supabase deleteConversation fallback:', (err as Error).message);
      }
    }
    const existing = mem.conversations.get(id);
    if (!existing || existing.user_id !== userId) return false;
    mem.conversations.delete(id);
    for (const [mid, m] of mem.messages.entries()) {
      if (m.conversation_id === id && m.user_id === userId) mem.messages.delete(mid);
    }
    return true;
  },

  // MESSAGES
  async listMessages(userId: string, conversationId: string): Promise<DbMessage[]> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMessage[]>(
          `messages?user_id=eq.${encodeURIComponent(userId)}&conversation_id=eq.${encodeURIComponent(conversationId)}&order=created_at.asc`
        );
        if (rows) return rows;
      } catch (err) {
        console.warn('[store] supabase listMessages fallback:', (err as Error).message);
      }
    }
    return Array.from(mem.messages.values())
      .filter((m) => m.user_id === userId && m.conversation_id === conversationId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  },

  async upsertMessage(msg: Omit<DbMessage, 'created_at'> & { created_at?: string }): Promise<DbMessage> {
    const record: DbMessage = { ...msg, created_at: msg.created_at || nowIso() };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMessage[]>('messages', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(record),
        });
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase upsertMessage fallback:', (err as Error).message);
      }
    }
    mem.messages.set(record.id, record);
    return record;
  },

  // PROJECTS
  async listProjects(userId: string): Promise<DbProject[]> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbProject[]>(
          `projects?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc`
        );
        if (rows) return rows;
      } catch (err) {
        console.warn('[store] supabase listProjects fallback:', (err as Error).message);
      }
    }
    return Array.from(mem.projects.values())
      .filter((p) => p.user_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async upsertProject(proj: Omit<DbProject, 'created_at' | 'updated_at'> & Partial<Pick<DbProject, 'created_at' | 'updated_at'>>): Promise<DbProject> {
    const ts = nowIso();
    const record: DbProject = {
      ...proj,
      created_at: proj.created_at || ts,
      updated_at: ts,
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbProject[]>('projects', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(record),
        });
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase upsertProject fallback:', (err as Error).message);
      }
    }
    mem.projects.set(record.id, record);
    return record;
  },

  async deleteProject(userId: string, id: string): Promise<boolean> {
    if (serverConfig.supabaseEnabled) {
      try {
        await supabaseRest(
          `projects?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
          { method: 'DELETE' }
        );
        return true;
      } catch (err) {
        console.warn('[store] supabase deleteProject fallback:', (err as Error).message);
      }
    }
    const existing = mem.projects.get(id);
    if (!existing || existing.user_id !== userId) return false;
    mem.projects.delete(id);
    return true;
  },

  // ATTACHMENTS
  async createAttachment(input: Omit<DbAttachment, 'id' | 'created_at'> & { id?: string }): Promise<DbAttachment> {
    const record: DbAttachment = {
      id: input.id || crypto.randomUUID(),
      ...input,
      created_at: nowIso(),
    };
    mem.attachments.set(record.id, record);
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbAttachment[]>('attachments', {
          method: 'POST',
          body: JSON.stringify(record),
        });
        if (rows?.[0]) {
          mem.attachments.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase createAttachment fallback:', (err as Error).message);
      }
    }
    return record;
  },

  async getAttachmentById(id: string): Promise<DbAttachment | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbAttachment[]>(
          `attachments?id=eq.${encodeURIComponent(id)}&limit=1`
        );
        if (rows?.[0]) {
          mem.attachments.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase getAttachment fallback:', (err as Error).message);
      }
    }
    return mem.attachments.get(id) ?? null;
  },

  async listAttachments(userId: string): Promise<DbAttachment[]> {
    const merged = new Map<string, DbAttachment>();
    for (const a of mem.attachments.values()) {
      if (a.user_id === userId) merged.set(a.id, a);
    }
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbAttachment[]>(
          `attachments?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=100`
        );
        if (rows) {
          for (const row of rows) {
            merged.set(row.id, row);
            mem.attachments.set(row.id, row);
          }
        }
      } catch (err) {
        console.warn('[store] supabase listAttachments fallback:', (err as Error).message);
      }
    }
    return Array.from(merged.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  // JOBS
  async findJobByIdempotency(userId: string, key: string): Promise<DbJob | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbJob[]>(
          `jobs?user_id=eq.${encodeURIComponent(userId)}&idempotency_key=eq.${encodeURIComponent(key)}&limit=1`
        );
        if (rows?.[0]) {
          mem.jobs.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase findJobByIdempotency fallback:', (err as Error).message);
      }
    }
    for (const j of mem.jobs.values()) {
      if (j.user_id === userId && j.idempotency_key === key) return j;
    }
    return null;
  },

  async createJob(job: Omit<DbJob, 'id' | 'created_at' | 'updated_at'> & { id?: string }): Promise<DbJob> {
    const ts = nowIso();
    const record: DbJob = {
      id: job.id || crypto.randomUUID(),
      ...job,
      created_at: ts,
      updated_at: ts,
    };
    mem.jobs.set(record.id, record);
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbJob[]>('jobs', {
          method: 'POST',
          body: JSON.stringify(record),
        });
        if (rows?.[0]) {
          mem.jobs.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase createJob fallback:', (err as Error).message);
      }
    }
    return record;
  },

  async updateJob(jobId: string, patch: Partial<DbJob>): Promise<DbJob | null> {
    const updated_at = nowIso();
    const existing = mem.jobs.get(jobId);
    if (existing) {
      mem.jobs.set(jobId, { ...existing, ...patch, updated_at });
    }
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbJob[]>(`jobs?id=eq.${encodeURIComponent(jobId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...patch, updated_at }),
        });
        if (rows?.[0]) {
          mem.jobs.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase updateJob fallback:', (err as Error).message);
      }
    }
    return mem.jobs.get(jobId) ?? null;
  },

  async getJobById(userId: string, jobId: string): Promise<DbJob | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbJob[]>(
          `jobs?id=eq.${encodeURIComponent(jobId)}&user_id=eq.${encodeURIComponent(userId)}&limit=1`
        );
        if (rows?.[0]) {
          mem.jobs.set(rows[0].id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase getJobById fallback:', (err as Error).message);
      }
    }
    const j = mem.jobs.get(jobId);
    return j && j.user_id === userId ? j : null;
  },

  async listJobs(userId: string): Promise<DbJob[]> {
    const merged = new Map<string, DbJob>();
    for (const j of mem.jobs.values()) {
      if (j.user_id === userId) merged.set(j.id, j);
    }
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbJob[]>(
          `jobs?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=100`
        );
        if (rows) {
          for (const row of rows) {
            merged.set(row.id, row);
            mem.jobs.set(row.id, row);
          }
        }
      } catch (err) {
        console.warn('[store] supabase listJobs fallback:', (err as Error).message);
      }
    }
    return Array.from(merged.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  // QUOTAS
  async getQuota(userId: string, periodDate = todayDate()): Promise<DbUsageQuota> {
    const key = `${userId}:${periodDate}`;
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbUsageQuota[]>(
          `usage_quotas?user_id=eq.${encodeURIComponent(userId)}&period_date=eq.${encodeURIComponent(periodDate)}&limit=1`
        );
        if (rows?.[0]) return rows[0];
      } catch (err) {
        console.warn('[store] supabase getQuota fallback:', (err as Error).message);
      }
    }
    return (
      mem.quotas.get(key) ?? {
        user_id: userId,
        period_date: periodDate,
        chat_count: 0,
        document_count: 0,
        image_count: 0,
        video_count: 0,
        research_count: 0,
        upload_bytes: 0,
        updated_at: nowIso(),
      }
    );
  },

  async incrementQuota(
    userId: string,
    delta: Partial<
      Pick<DbUsageQuota, 'chat_count' | 'document_count' | 'image_count' | 'video_count' | 'research_count' | 'upload_bytes'>
    >
  ): Promise<DbUsageQuota> {
    const period_date = todayDate();
    const current = await this.getQuota(userId, period_date);
    const next: DbUsageQuota = {
      user_id: userId,
      period_date,
      chat_count: current.chat_count + (delta.chat_count || 0),
      document_count: current.document_count + (delta.document_count || 0),
      image_count: current.image_count + (delta.image_count || 0),
      video_count: (current.video_count || 0) + (delta.video_count || 0),
      research_count: current.research_count + (delta.research_count || 0),
      upload_bytes: current.upload_bytes + (delta.upload_bytes || 0),
      updated_at: nowIso(),
    };
    const key = `${userId}:${period_date}`;
    mem.quotas.set(key, next);
    if (serverConfig.supabaseEnabled) {
      try {
        await supabaseRest('usage_quotas', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(next),
        });
      } catch (err) {
        console.warn('[store] supabase incrementQuota fallback:', (err as Error).message);
      }
    }
    return next;
  },

  // AUDIT LOGS
  async addAuditLog(entry: Omit<DbAuditLog, 'id' | 'created_at'>): Promise<void> {
    const record: DbAuditLog = {
      id: crypto.randomUUID(),
      ...entry,
      template_slug: entry.template_slug ?? null,
      created_at: nowIso(),
    };
    mem.auditLogs.unshift(record);
    if (mem.auditLogs.length > 500) mem.auditLogs.length = 500;
    if (record.template_slug || record.status !== 'ok') {
      console.info(
        '[audit] op=%s source=%s model=%s status=%s latencyMs=%s template=%s%s',
        record.operation,
        record.route_source,
        record.model_name ?? '-',
        record.status,
        record.latency_ms ?? 0,
        record.template_slug ?? '-',
        record.error_code ? ` err=${record.error_code}` : ''
      );
    }
    if (serverConfig.supabaseEnabled) {
      try {
        const { template_slug: _omitTemplate, ...supabasePayload } = record;
        await supabaseRest('model_audit_logs', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify(supabasePayload),
        });
      } catch {
        // Non-blocking audit log write
      }
    }
  },

  async listAuditLogs(userId: string, limit = 40): Promise<DbAuditLog[]> {
    return mem.auditLogs.filter((l) => l.user_id === userId).slice(0, limit);
  },

  // SHARED CONVERSATIONS (public read-only snapshots with automatic memory fallback)
  async createSharedConversation(record: SharedConversationRecord): Promise<SharedConversationRecord> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<SharedConversationRecord[]>('shared_conversations', {
          method: 'POST',
          body: JSON.stringify(record),
        });
        if (rows?.[0]) {
          mem.sharedConversations.set(record.id, rows[0]);
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase createSharedConversation fallback:', (err as Error).message);
      }
    }
    mem.sharedConversations.set(record.id, record);
    return record;
  },

  async getSharedConversation(shareId: string): Promise<SharedConversationRecord | null> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<SharedConversationRecord[]>(
          `shared_conversations?id=eq.${encodeURIComponent(shareId)}&limit=1`
        );
        if (rows?.[0]) {
          return rows[0];
        }
      } catch (err) {
        console.warn('[store] supabase getSharedConversation fallback:', (err as Error).message);
      }
    }
    return mem.sharedConversations.get(shareId) ?? null;
  },

  async revokeSharedConversation(shareId: string): Promise<boolean> {
    let updated = false;
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<SharedConversationRecord[]>(
          `shared_conversations?id=eq.${encodeURIComponent(shareId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ is_revoked: true }),
          }
        );
        if (rows && rows.length > 0) {
          updated = true;
        }
      } catch (err) {
        console.warn('[store] supabase revokeSharedConversation fallback:', (err as Error).message);
      }
    }
    const existing = mem.sharedConversations.get(shareId);
    if (existing) {
      mem.sharedConversations.set(shareId, { ...existing, is_revoked: true });
      updated = true;
    }
    return updated;
  },

  // OPT-IN MEMORY (migration 005_user_memory.sql)
  // Supabase first when configured; on any Supabase error (most likely
  // migration 005 not applied yet) fall back to in-process maps and report
  // storage='memory' so callers never claim durability they do not have.
  // Successful Supabase writes are also cached in-process so a later
  // transient Supabase failure still sees the last known state.
  async getMemoryConsent(userId: string): Promise<MemoryStoredResult<DbMemoryConsent | null>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryConsent[]>(
          `user_memory_consent?user_id=eq.${encodeURIComponent(userId)}&limit=1`
        );
        if (rows) {
          const row = rows[0] ?? null;
          const cached = mem.memoryConsent.get(userId);
          const value = row
            ? {
                ...row,
                last_consolidated_at:
                  row.last_consolidated_at ?? cached?.last_consolidated_at ?? null,
              }
            : null;
          if (value) mem.memoryConsent.set(userId, value);
          return { value, storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory getMemoryConsent fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    return { value: mem.memoryConsent.get(userId) ?? null, storage: 'memory' };
  },

  async setMemoryConsent(
    userId: string,
    enabled: boolean
  ): Promise<MemoryStoredResult<DbMemoryConsent>> {
    const previous = mem.memoryConsent.get(userId);
    const record: DbMemoryConsent = {
      user_id: userId,
      enabled,
      updated_at: nowIso(),
      ...(previous?.last_consolidated_at
        ? { last_consolidated_at: previous.last_consolidated_at }
        : {}),
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryConsent[]>('user_memory_consent', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(record),
        });
        if (rows?.[0]) {
          mem.memoryConsent.set(userId, rows[0]);
          return { value: rows[0], storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory setMemoryConsent fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    mem.memoryConsent.set(userId, record);
    return { value: record, storage: 'memory' };
  },

  // Fase 2: daftar user yang consent-nya aktif untuk sweep terjadwal.
  // Hanya user_id + last_consolidated_at yang dibutuhkan scheduler; isi
  // memory tidak pernah dibaca di sini.
  async listEnabledMemoryConsents(
    limit = 100
  ): Promise<MemoryStoredResult<DbMemoryConsent[]>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryConsent[]>(
          `user_memory_consent?enabled=eq.true&order=last_consolidated_at.asc.nullsfirst&limit=${limit}`
        );
        if (rows) {
          for (const row of rows) mem.memoryConsent.set(row.user_id, row);
          return { value: rows, storage: 'supabase' };
        }
      } catch (err) {
        // Migration 009 belum jalan -> kolom last_consolidated_at belum ada.
        // Coba lagi tanpa order kolom itu; due-check jatuh ke "belum pernah"
        // dan lock in-process mencegah spam selama proses hidup.
        try {
          const rows = await supabaseRest<DbMemoryConsent[]>(
            `user_memory_consent?enabled=eq.true&limit=${limit}`
          );
          if (rows) {
            for (const row of rows) {
              const cached = mem.memoryConsent.get(row.user_id);
              mem.memoryConsent.set(row.user_id, {
                ...row,
                last_consolidated_at: cached?.last_consolidated_at ?? row.last_consolidated_at ?? null,
              });
            }
            return {
              value: rows.map((row) => mem.memoryConsent.get(row.user_id) ?? row),
              storage: 'supabase',
            };
          }
        } catch {
          console.warn(
            '[store] supabase memory listEnabledMemoryConsents fallback:',
            (err as Error).message
          );
        }
      }
    }
    const value = Array.from(mem.memoryConsent.values())
      .filter((row) => row.enabled)
      .sort((a, b) =>
        String(a.last_consolidated_at ?? '').localeCompare(String(b.last_consolidated_at ?? ''))
      )
      .slice(0, limit);
    return { value, storage: 'memory' };
  },

  async markMemoryConsolidated(
    userId: string,
    at: string
  ): Promise<MemoryStoredResult<boolean>> {
    const current = await this.getMemoryConsent(userId);
    if (!current.value?.enabled) return { value: false, storage: current.storage };
    const record: DbMemoryConsent = {
      ...current.value,
      last_consolidated_at: at,
    };
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryConsent[]>(
          `user_memory_consent?user_id=eq.${encodeURIComponent(userId)}&enabled=eq.true`,
          {
            method: 'PATCH',
            body: JSON.stringify({ last_consolidated_at: at }),
          }
        );
        if (rows && rows.length > 0) {
          mem.memoryConsent.set(userId, { ...rows[0], last_consolidated_at: at });
          return { value: true, storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory markMemoryConsolidated fallback (migration 009?):',
          (err as Error).message
        );
      }
    }
    mem.memoryConsent.set(userId, record);
    return { value: true, storage: 'memory' };
  },

  async listMemoryItems(
    userId: string,
    limit = 200
  ): Promise<MemoryStoredResult<DbMemoryItem[]>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryItem[]>(
          `user_memory_items?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=${limit}`
        );
        if (rows) {
          for (const row of rows) mem.memoryItems.set(row.id, row);
          return { value: rows, storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory listMemoryItems fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    const value = Array.from(mem.memoryItems.values())
      .filter((item) => item.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
    return { value, storage: 'memory' };
  },

  // Callers must scope `item.user_id` to the authenticated subject and, for
  // updates, verify ownership first (memoryStore does): the upsert merges on
  // the primary key, so an unchecked id could overwrite another user's row.
  async upsertMemoryItem(item: DbMemoryItem): Promise<MemoryStoredResult<DbMemoryItem>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryItem[]>('user_memory_items', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(item),
        });
        if (rows?.[0]) {
          mem.memoryItems.set(rows[0].id, rows[0]);
          return { value: rows[0], storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory upsertMemoryItem fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    const existing = mem.memoryItems.get(item.id);
    if (existing && existing.user_id !== item.user_id) {
      // Never let an in-memory upsert steal another user's item.
      return { value: existing, storage: 'memory' };
    }
    mem.memoryItems.set(item.id, item);
    return { value: item, storage: 'memory' };
  },

  async deleteMemoryItem(
    userId: string,
    id: string
  ): Promise<MemoryStoredResult<boolean>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryItem[]>(
          `user_memory_items?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
          { method: 'DELETE' }
        );
        if (rows) {
          // Also drop any in-process copy (e.g. written during an earlier
          // fallback) so it cannot resurrect on a later fallback read.
          const cached = mem.memoryItems.get(id);
          const hadCached = Boolean(cached && cached.user_id === userId);
          if (hadCached) mem.memoryItems.delete(id);
          return { value: rows.length > 0 || hadCached, storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory deleteMemoryItem fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    const existing = mem.memoryItems.get(id);
    if (!existing || existing.user_id !== userId) return { value: false, storage: 'memory' };
    mem.memoryItems.delete(id);
    return { value: true, storage: 'memory' };
  },

  async clearMemoryItems(userId: string): Promise<MemoryStoredResult<number>> {
    if (serverConfig.supabaseEnabled) {
      try {
        const rows = await supabaseRest<DbMemoryItem[]>(
          `user_memory_items?user_id=eq.${encodeURIComponent(userId)}`,
          { method: 'DELETE' }
        );
        if (rows) {
          for (const [id, item] of mem.memoryItems.entries()) {
            if (item.user_id === userId) mem.memoryItems.delete(id);
          }
          return { value: rows.length, storage: 'supabase' };
        }
      } catch (err) {
        console.warn(
          '[store] supabase memory clearMemoryItems fallback (migration 005?):',
          (err as Error).message
        );
      }
    }
    let cleared = 0;
    for (const [id, item] of mem.memoryItems.entries()) {
      if (item.user_id === userId) {
        mem.memoryItems.delete(id);
        cleared += 1;
      }
    }
    return { value: cleared, storage: 'memory' };
  },
};
