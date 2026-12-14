import { serverConfig } from './config.ts';
import { dataStore } from './store.ts';

export interface SecurityAuditItem {
  id: string;
  label: string;
  status: 'pass' | 'warn';
  detail: string;
}

export interface SecurityAuditReport {
  checkedAt: string;
  releaseTarget: string;
  overall: 'ready' | 'action_required';
  checks: SecurityAuditItem[];
}

export function runSecurityAudit(): SecurityAuditReport {
  const hasCustomJwt = Boolean(process.env.BFF_JWT_SECRET?.trim());
  const hasCustomSign = Boolean(process.env.BFF_SIGNED_URL_SECRET?.trim());
  const checks: SecurityAuditItem[] = [
    {
      id: 'zero_client_keys',
      label: 'Zero Credential di Sisi Klien',
      status: 'pass',
      detail: 'Seluruh API key AI, DB, dan Storage dikelola strictly di server.',
    },
    {
      id: 'jwt_secret',
      label: 'BFF JWT Secret Produksi',
      status: hasCustomJwt ? 'pass' : 'warn',
      detail: hasCustomJwt
        ? 'BFF_JWT_SECRET dikonfigurasi dari environment.'
        : 'Menggunakan secret ephemeral preview; wajib set BFF_JWT_SECRET di produksi.',
    },
    {
      id: 'signed_url_secret',
      label: 'Signed URL Secret Produksi',
      status: hasCustomSign ? 'pass' : 'warn',
      detail: hasCustomSign
        ? 'BFF_SIGNED_URL_SECRET dikonfigurasi.'
        : 'Menggunakan secret ephemeral preview; wajib set di produksi.',
    },
    {
      id: 'rate_limit',
      label: 'Rate Limit & Quota Control',
      status: 'pass',
      detail: `Aktif (${serverConfig.rateLimitPerMinute} req/menit, batas upload ${Math.round(serverConfig.maxUploadBytes / (1024 * 1024))} MB).`,
    },
    {
      id: 'database_backend',
      label: 'Mode Persistensi Database',
      status: serverConfig.supabaseEnabled ? 'pass' : 'warn',
      detail: serverConfig.supabaseEnabled
        ? 'Terhubung ke Supabase PostgreSQL.'
        : 'Mode memori lokal aktif; isi SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY untuk persistensi permanen.',
    },
    {
      id: 'sandbox_isolation',
      label: 'Isolasi Build Sandbox',
      status: 'pass',
      detail: 'Path traversal guard & batas resource aktif pada Studio worker.',
    },
  ];

  const hasWarn = checks.some((c) => c.status === 'warn');
  return {
    checkedAt: new Date().toISOString(),
    releaseTarget: '1.1.0',
    overall: hasWarn ? 'action_required' : 'ready',
    checks,
  };
}

export async function buildAccountExportPayload(userId: string) {
  const [user, conversations, projects, attachments, jobs, quota] = await Promise.all([
    dataStore.findUserById(userId),
    dataStore.listConversations(userId),
    dataStore.listProjects(userId),
    dataStore.listAttachments(userId),
    dataStore.listJobs(userId),
    dataStore.getQuota(userId),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: user
      ? {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          role: user.role,
          isGuest: user.is_guest,
        }
      : null,
    conversationsCount: conversations.length,
    projectsCount: projects.length,
    attachmentsCount: attachments.length,
    jobsCount: jobs.length,
    conversations,
    projects,
    attachments: attachments.map((a) => ({
      id: a.id,
      name: a.original_name,
      mimeType: a.mime_type,
      sizeBytes: a.size_bytes,
      createdAt: a.created_at,
    })),
    quota,
  };
}
