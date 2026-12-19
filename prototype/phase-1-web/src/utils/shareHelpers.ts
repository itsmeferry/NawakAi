import type { BffShareMessageInput } from '../services/bffClient';

const CLIENT_BLOCKED_FILE_SEGMENTS_RE =
  /(^|\/)(\.env(\.[^/]*)?|\.git|\.ssh|\.npmrc|\.pypirc|id_rsa|id_ed25519|node_modules|credentials\.json|service[-_]?account[^/]*\.json|google-services\.json|local\.properties|keystore\.properties|secrets?\.(json|ya?ml|toml|ts|js))$/i;

const CLIENT_BLOCKED_FILE_EXT_RE =
  /\.(pem|key|p12|pfx|jks|keystore|base64|crt|cer|der)$/i;

export function isClientSensitiveFilePath(rawPath: string): boolean {
  const normalized = rawPath.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('..')) return true;
  if (CLIENT_BLOCKED_FILE_SEGMENTS_RE.test(normalized)) return true;
  if (CLIENT_BLOCKED_FILE_EXT_RE.test(normalized)) return true;
  const leaf = normalized.split('/').pop() || '';
  return /(secret|token|apikey|api_key|private_key|password|keystore)/i.test(leaf);
}

export function formatReadableTranscript(
  title: string,
  messages: BffShareMessageInput[]
): string {
  const cleanTitle = title.trim() || 'Obrolan NawakAi';
  const lines = [`Judul: ${cleanTitle}`, ''];
  for (const m of messages) {
    const body = (m.content || '').trim();
    if (!body) continue;
    const label = m.role === 'user' ? 'User' : 'NawakAi';
    lines.push(`${label}:`);
    lines.push(body);
    lines.push('');
  }
  return lines.join('\n').trim();
}
