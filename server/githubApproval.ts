import crypto from 'node:crypto';

export type GitHubWriteAction = 'create_branch' | 'commit' | 'push' | 'create_pr';

export interface GitHubApprovalRequest {
  id: string;
  userId: string;
  repo: string;
  action: GitHubWriteAction;
  branch: string;
  summary: string;
  status: 'pending_approval' | 'approved' | 'rejected' | 'expired';
  createdAt: string;
  expiresAt: string;
  decidedAt: string | null;
}

const approvalRequests = new Map<string, GitHubApprovalRequest>();

export function createGitHubApprovalRequest(params: {
  userId: string;
  repo: string;
  action: GitHubWriteAction;
  branch: string;
  summary: string;
}): GitHubApprovalRequest {
  const now = Date.now();
  const req: GitHubApprovalRequest = {
    id: `gh_apr_${crypto.randomUUID().slice(0, 8)}`,
    userId: params.userId,
    repo: params.repo.trim().slice(0, 120),
    action: params.action,
    branch: params.branch.trim().slice(0, 80) || 'main',
    summary: params.summary.trim().slice(0, 280),
    status: 'pending_approval',
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 15 * 60_000).toISOString(),
    decidedAt: null,
  };
  approvalRequests.set(req.id, req);
  return req;
}

export function listGitHubApprovals(userId: string): GitHubApprovalRequest[] {
  const now = Date.now();
  return Array.from(approvalRequests.values())
    .filter((r) => r.userId === userId)
    .map((r) => {
      if (r.status === 'pending_approval' && new Date(r.expiresAt).getTime() < now) {
        r.status = 'expired';
      }
      return r;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function decideGitHubApproval(
  userId: string,
  approvalId: string,
  decision: 'approved' | 'rejected'
): { ok: boolean; error?: string; request?: GitHubApprovalRequest } {
  const req = approvalRequests.get(approvalId);
  if (!req || req.userId !== userId) {
    return { ok: false, error: 'Permintaan persetujuan tidak ditemukan.' };
  }
  if (req.status !== 'pending_approval') {
    return { ok: false, error: `Permintaan sudah berstatus "${req.status}".` };
  }
  if (new Date(req.expiresAt).getTime() < Date.now()) {
    req.status = 'expired';
    return { ok: false, error: 'Permintaan persetujuan sudah kedaluwarsa (15 menit).' };
  }
  req.status = decision;
  req.decidedAt = new Date().toISOString();
  return { ok: true, request: req };
}
