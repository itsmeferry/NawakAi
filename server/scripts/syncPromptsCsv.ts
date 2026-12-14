/**
 * CLI sync script: fetches CC0 prompt templates from f/prompts.chat CSV
 * and upserts into Postgres/Supabase `prompt_templates` without overwriting
 * rows marked `is_custom = true`.
 *
 * Usage: npm run sync:prompts
 */
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serverConfig } from '../config.ts';
import { CURATED_SEED_TEMPLATES, type PromptSurface } from '../promptEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PROMPTS_CSV_URL =
  'https://raw.githubusercontent.com/f/prompts.chat/main/prompts.csv';

const STUDIO_KEYWORDS =
  /\b(code|coding|developer|programming|software|engineer|javascript|typescript|python|react|node|web|website|app|android|kotlin|sql|database|postgres|ui|ux|css|html|api|debug|regex|game|docker|linux|git|architect)\b/i;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes (""),
 * and embedded newlines inside prompt bodies.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function classifySurface(actTitle: string, promptBody: string): PromptSurface {
  return STUDIO_KEYWORDS.test(`${actTitle} ${promptBody.slice(0, 260)}`)
    ? 'STUDIO'
    : 'NGOBROL';
}

function shortPillLabel(actTitle: string): string {
  const cleaned = actTitle
    .replace(/^(act as an?|bertindak sebagai)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.split(' ').slice(0, 3).join(' ').slice(0, 28) || 'Bantuan Cepat';
}

function pickIcon(surface: PromptSurface, text: string): string {
  const lower = text.toLowerCase();
  if (surface === 'STUDIO') {
    if (/game/.test(lower)) return 'gamepad-2';
    if (/sql|database|postgres/.test(lower)) return 'database';
    if (/ui|ux|css|design/.test(lower)) return 'layout';
    if (/debug|audit|security/.test(lower)) return 'shield-check';
    if (/web|react|html/.test(lower)) return 'globe';
    return 'code-2';
  }
  if (/summary|ringkas|note/.test(lower)) return 'file-text';
  if (/research|fact|search/.test(lower)) return 'search';
  if (/todo|plan|task/.test(lower)) return 'check-square';
  if (/email|reply|message/.test(lower)) return 'message-square';
  return 'sparkles';
}

interface UpsertRow {
  slug: string;
  act_title: string;
  pill_label: string;
  surface: PromptSurface;
  category: string;
  prompt_body: string;
  starter_text: string | null;
  icon: string;
  is_featured: boolean;
  is_custom: boolean;
}

async function fetchCustomSlugs(): Promise<Set<string>> {
  const url =
    `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
    `?is_custom=eq.true&select=slug`;
  const res = await fetch(url, {
    headers: {
      apikey: serverConfig.supabaseServiceRoleKey,
      Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
    },
  });
  if (!res.ok) return new Set();
  const rows = (await res.json()) as Array<{ slug: string }>;
  return new Set(rows.map((r) => r.slug));
}

async function upsertBatch(rows: UpsertRow[]): Promise<number> {
  if (rows.length === 0) return 0;
  const res = await fetch(
    `${serverConfig.supabaseUrl}/rest/v1/prompt_templates?on_conflict=slug`,
    {
      method: 'POST',
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(rows),
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Supabase upsert failed (${res.status}): ${body.slice(0, 240)}`);
  }
  return rows.length;
}

async function main() {
  if (!serverConfig.supabaseEnabled) {
    console.error(
      'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di .env. Jalankan migrasi 002_prompt_templates.sql dulu lalu coba lagi.'
    );
    process.exit(1);
  }

  console.log('1) Menyemai template kurasi bahasa Indonesia (12 pill)...');
  const seedRows: UpsertRow[] = CURATED_SEED_TEMPLATES.map((t) => ({
    slug: t.slug,
    act_title: t.act_title,
    pill_label: t.pill_label,
    surface: t.surface,
    category: t.category,
    prompt_body: t.prompt_body,
    starter_text: t.starter_text,
    icon: t.icon,
    is_featured: t.is_featured,
    is_custom: true,
  }));
  await upsertBatch(seedRows);

  console.log(`2) Mengunduh dataset CC0 dari ${PROMPTS_CSV_URL}...`);
  const csvRes = await fetch(PROMPTS_CSV_URL);
  if (!csvRes.ok) {
    throw new Error(`Gagal mengunduh CSV (${csvRes.status})`);
  }
  const csvText = await csvRes.text();
  const parsed = parseCsvRows(csvText);
  if (parsed.length < 2) {
    throw new Error('Isi CSV kosong atau tidak valid.');
  }

  const header = parsed[0].map((h) => h.trim().toLowerCase());
  const actIdx = header.indexOf('act');
  const promptIdx = header.indexOf('prompt');
  if (actIdx === -1 || promptIdx === -1) {
    throw new Error(`Kolom CSV tidak sesuai (ditemukan: ${header.join(', ')})`);
  }

  const protectedSlugs = await fetchCustomSlugs();
  const seen = new Set<string>();
  const toUpsert: UpsertRow[] = [];

  for (let i = 1; i < parsed.length; i++) {
    const cols = parsed[i];
    const actTitle = (cols[actIdx] ?? '').trim();
    const promptBody = (cols[promptIdx] ?? '').trim();
    if (!actTitle || promptBody.length < 20) continue;

    const slug = slugify(`cc0-${actTitle}`);
    if (!slug || seen.has(slug) || protectedSlugs.has(slug)) continue;
    seen.add(slug);

    const surface = classifySurface(actTitle, promptBody);
    toUpsert.push({
      slug,
      act_title: actTitle.slice(0, 140),
      pill_label: shortPillLabel(actTitle),
      surface,
      category: surface === 'STUDIO' ? 'coding' : 'general',
      prompt_body: promptBody,
      starter_text: `${shortPillLabel(actTitle)}: `,
      icon: pickIcon(surface, `${actTitle} ${promptBody}`),
      is_featured: false,
      is_custom: false,
    });
  }

  const chunkSize = 50;
  let total = 0;
  for (let i = 0; i < toUpsert.length; i += chunkSize) {
    const chunk = toUpsert.slice(i, i + chunkSize);
    total += await upsertBatch(chunk);
  }

  console.log(
    `Selesai! Seed kurasi: ${seedRows.length}, Template CSV disinkronkan: ${total} (dilewati custom: ${protectedSlugs.size}).`
  );
}

main().catch((err) => {
  console.error('Sync gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
