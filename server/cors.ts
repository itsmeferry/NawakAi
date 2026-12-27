/**
 * Allowlist origin CORS BFF.
 *
 * Origin asing tidak lagi dipantulkan dengan credentials: hanya
 * aplikasi NawakAi sendiri (WebView Capacitor, localhost dev, APP_URL,
 * dan daftar eksplisit CORS_ALLOWED_ORIGINS) yang boleh membaca
 * respons lintas origin. Klien non-browser tanpa header Origin tetap
 * dilayani (CORS hanya mekanisme browser).
 */
export function parseAllowedOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function isAllowedCorsOrigin(
  origin: string,
  options: { appUrl?: string; extraOrigins?: string[] } = {}
): boolean {
  const clean = origin.trim().replace(/\/+$/, '');
  if (!clean) return false;
  if (clean === 'capacitor://localhost' || clean === 'ionic://localhost') return true;
  let url: URL;
  try {
    url = new URL(clean);
  } catch {
    return false;
  }
  if (
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
  ) {
    return true;
  }
  const allowed = new Set<string>();
  if (options.appUrl) {
    try {
      allowed.add(new URL(options.appUrl).origin);
    } catch {
      // APP_URL tidak valid: abaikan, jangan longgarkan CORS.
    }
  }
  for (const extra of options.extraOrigins ?? []) allowed.add(extra.replace(/\/+$/, ''));
  return allowed.has(clean);
}
