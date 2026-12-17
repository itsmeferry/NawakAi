import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Ephemeral fallback secrets for local/preview ONLY when env vars are unset.
// In production, always set BFF_JWT_SECRET and BFF_SIGNED_URL_SECRET in .env.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralSignedUrlSecret = crypto.randomBytes(32).toString('hex');

export function getEnv(name: string, fallback = ''): string {
  const val = process.env[name]?.trim();
  return val || fallback;
}

export const serverConfig = {
  port: Number(process.env.APP_PORT) || 3000,
  nodeEnv: getEnv('NODE_ENV', 'development'),
  appUrl: getEnv('APP_URL', 'http://localhost:3000'),

  jwtSecret: getEnv('BFF_JWT_SECRET', ephemeralJwtSecret),
  accessTtlSeconds: Math.max(300, Number(process.env.BFF_ACCESS_TTL_SECONDS) || 900),
  refreshTtlSeconds: Math.max(3600, Number(process.env.BFF_REFRESH_TTL_SECONDS) || 604800),
  signedUrlSecret: getEnv('BFF_SIGNED_URL_SECRET', ephemeralSignedUrlSecret),

  omniRouteBaseUrl: getEnv('OMNIROUTE_BASE_URL', 'https://omniroute-app-production-0845945b.up.railway.app/v1').replace(/\/+$/, ''),
  omniRouteA2aUrl: getEnv('OMNIROUTE_A2A_URL', 'https://omniroute-app-production-0845945b.up.railway.app/a2a').replace(/\/+$/, ''),
  omniRouteApiKey: getEnv('OMNIROUTE_API_KEY', ''),
  omniRouteAgentId: getEnv('OMNIROUTE_AGENT_ID', 'agent-itsmefsw'),

  geminiFallbackModel: getEnv('GEMINI_MODEL', 'gemini-2.5-flash'),
  geminiFallbackModels: Array.from(
    new Set(
      [
        getEnv('GEMINI_MODEL', 'gemini-2.5-flash'),
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-4-hydrogen',
      ].filter(Boolean)
    )
  ),
  get geminiApiKey(): string | null {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key || key === 'MY_GEMINI_API_KEY') return null;
    return key;
  },

  supabaseUrl: getEnv('SUPABASE_URL', '').replace(/\/+$/, ''),
  supabaseServiceRoleKey: getEnv('SUPABASE_SERVICE_ROLE_KEY', ''),
  supabaseStorageBucket: getEnv('SUPABASE_STORAGE_BUCKET', 'nawakai-artifacts'),

  get supabaseEnabled(): boolean {
    return Boolean(this.supabaseUrl && this.supabaseServiceRoleKey);
  },

  storageProvider: getEnv('STORAGE_PROVIDER', 'auto') as 'auto' | 'supabase' | 's3' | 'r2' | 'local',
  s3Endpoint: getEnv('S3_ENDPOINT', '').replace(/\/+$/, ''),
  s3Region: getEnv('S3_REGION', 'auto'),
  s3Bucket: getEnv('S3_BUCKET', 'nawakai-artifacts'),
  s3AccessKeyId: getEnv('S3_ACCESS_KEY_ID', ''),
  s3SecretAccessKey: getEnv('S3_SECRET_ACCESS_KEY', ''),

  cloudflareAccountId: getEnv('CLOUDFLARE_ACCOUNT_ID', ''),
  cloudflareApiToken: getEnv('CLOUDFLARE_API_TOKEN', ''),
  cloudflareImageModel: getEnv('CLOUDFLARE_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell'),

  videoApiBaseUrl: getEnv('VIDEO_API_BASE_URL', '').replace(/\/+$/, ''),
  videoApiKey: getEnv('VIDEO_API_KEY', ''),
  videoModel: getEnv('VIDEO_MODEL', ''),

  rateLimitPerMinute: Math.max(5, Number(process.env.RATE_LIMIT_PER_MINUTE) || 30),
  dailyChatQuota: Math.max(10, Number(process.env.DAILY_CHAT_QUOTA) || 200),
  dailyImageQuota: Math.max(5, Number(process.env.DAILY_IMAGE_QUOTA) || 25),
  dailyVideoQuota: Math.max(1, Number(process.env.DAILY_VIDEO_QUOTA) || 10),
  dailyDocQuota: Math.max(5, Number(process.env.DAILY_DOC_QUOTA) || 40),
  maxUploadBytes: Math.max(1024 * 1024, Number(process.env.MAX_UPLOAD_BYTES) || 15 * 1024 * 1024),
};

export function hasRealOmniRouteKey(): boolean {
  return Boolean(serverConfig.omniRouteApiKey && serverConfig.omniRouteBaseUrl);
}

export function hasCloudflareImageConfig(): boolean {
  return Boolean(serverConfig.cloudflareAccountId && serverConfig.cloudflareApiToken);
}

export function hasVideoProviderConfig(): boolean {
  return Boolean(serverConfig.videoApiBaseUrl && serverConfig.videoApiKey);
}
