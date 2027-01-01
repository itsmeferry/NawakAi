// P2 Riset Mendalam: rencana riset yang bisa diedit pengguna sebelum
// dijalankan, lalu laporan bersitasi yang bisa diunduh sebagai berkas.
// Pencarian memakai jalur riset bersitasi yang sudah ada
// (runLiveWebResearch: Tavily -> Jina -> grounding -> Bing, gerbang
// relevansi sitasi). Modul ini tidak mengarang sumber: langkah tanpa
// sitasi relevan dilaporkan jujur di dalam laporan.
import { runLiveWebResearch, type ResearchSearchResult, type VerifiedCitation } from './webSearch.ts';

export interface DeepResearchStep {
  id: string;
  title: string;
  query: string;
}

export interface DeepResearchPlan {
  topic: string;
  steps: DeepResearchStep[];
}

export interface DeepResearchReport {
  topic: string;
  filename: string;
  markdown: string;
  citations: VerifiedCitation[];
  stepsRun: number;
  stepsFailed: number;
}

export const DEEP_RESEARCH_MAX_STEPS = 8;

const PLAN_TEMPLATES: Array<{ title: string; querySuffix: string }> = [
  { title: 'Gambaran umum', querySuffix: 'pengertian dan gambaran umum' },
  { title: 'Data dan fakta terbaru', querySuffix: 'data fakta terbaru' },
  { title: 'Perbandingan dan sudut pandang', querySuffix: 'perbandingan kelebihan kekurangan' },
  { title: 'Risiko dan keterbatasan', querySuffix: 'risiko keterbatasan masalah' },
  { title: 'Kesimpulan dan rekomendasi', querySuffix: 'kesimpulan rekomendasi' },
];

/** Rencana awal deterministik dari topik; pengguna mengeditnya di klien. */
export function buildDeepResearchPlan(topicRaw: string): DeepResearchPlan | null {
  const topic = topicRaw.replace(/\s+/g, ' ').trim().slice(0, 300);
  if (topic.length < 3) return null;
  return {
    topic,
    steps: PLAN_TEMPLATES.map((t, i) => ({
      id: `langkah-${i + 1}`,
      title: t.title,
      query: `${topic} ${t.querySuffix}`.slice(0, 500),
    })),
  };
}

/** Validasi langkah hasil editan pengguna; null bila tidak sah. */
export function sanitizeDeepResearchSteps(raw: unknown): DeepResearchStep[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > DEEP_RESEARCH_MAX_STEPS) return null;
  const steps: DeepResearchStep[] = [];
  for (const [i, item] of raw.entries()) {
    if (!item || typeof item !== 'object') return null;
    const title = String((item as { title?: unknown }).title ?? '').replace(/\s+/g, ' ').trim();
    const query = String((item as { query?: unknown }).query ?? '').replace(/\s+/g, ' ').trim();
    if (!title || title.length > 120 || query.length < 3 || query.length > 500) return null;
    steps.push({ id: `langkah-${i + 1}`, title, query });
  }
  return steps;
}

export function deepResearchFilename(topic: string): string {
  const slug = topic
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `laporan-riset-${slug || 'nawakai'}.md`;
}

type ResearchExecutor = (params: { userId?: string; query: string }) => Promise<ResearchSearchResult>;

/**
 * Jalankan rencana langkah demi langkah. Setiap langkah memakai riset
 * bersitasi existing; sitasi didedupe global dan dinomori [n] di laporan.
 * Langkah yang gagal/tanpa sitasi tetap ditulis jujur, bukan dihilangkan.
 */
export async function runDeepResearch(params: {
  userId?: string;
  topic: string;
  steps: DeepResearchStep[];
  executor?: ResearchExecutor;
  now?: Date;
}): Promise<DeepResearchReport> {
  const run = params.executor ?? runLiveWebResearch;
  const citations: VerifiedCitation[] = [];
  const indexByUrl = new Map<string, number>();
  const sections: string[] = [];
  let stepsFailed = 0;

  for (const [i, step] of params.steps.entries()) {
    let body: string;
    try {
      const result = await run({ userId: params.userId, query: step.query });
      const markers: string[] = [];
      for (const citation of result.citations) {
        let idx = indexByUrl.get(citation.url);
        if (idx === undefined) {
          citations.push(citation);
          idx = citations.length;
          indexByUrl.set(citation.url, idx);
        }
        markers.push(`[${idx}]`);
      }
      const summary = result.summary.trim();
      body = summary || 'Tidak ada ringkasan yang dihasilkan untuk langkah ini.';
      if (markers.length > 0) {
        body += `\n\nSumber langkah ini: ${[...new Set(markers)].join(' ')}`;
      } else {
        body += '\n\n_Catatan: langkah ini tidak menemukan sumber relevan, jadi isinya belum terverifikasi sitasi._';
      }
    } catch {
      stepsFailed += 1;
      body = '_Langkah ini gagal dijalankan (penyedia pencarian tidak menjawab). Coba jalankan lagi nanti._';
    }
    sections.push(`## ${i + 1}. ${step.title}\n\n_Pencarian: ${step.query}_\n\n${body}`);
  }

  const tanggal = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(params.now ?? new Date());

  const sourceList =
    citations.length > 0
      ? citations.map((c, i) => `${i + 1}. [${c.title}](${c.url}) — ${c.domain}`).join('\n')
      : '_Tidak ada sumber relevan yang ditemukan pada riset ini._';

  const markdown = [
    `# Laporan Riset Mendalam: ${params.topic}`,
    '',
    `Disusun NawakAi pada ${tanggal} (WIB) dari ${params.steps.length} langkah rencana yang disetujui pengguna.`,
    '',
    '## Rencana riset',
    '',
    ...params.steps.map((s, i) => `${i + 1}. **${s.title}** — ${s.query}`),
    '',
    ...sections.flatMap((s) => [s, '']),
    '## Daftar sumber',
    '',
    sourceList,
    '',
    '---',
    'Sitasi menandai sumber yang benar-benar ditemukan dan lolos gerbang relevansi; kebenaran isi sumber tetap perlu dibaca pada tautannya.',
    '',
  ].join('\n');

  return {
    topic: params.topic,
    filename: deepResearchFilename(params.topic),
    markdown,
    citations,
    stepsRun: params.steps.length,
    stepsFailed,
  };
}
