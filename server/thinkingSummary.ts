// T5 ringkasan cara berpikir: langkah NYATA yang benar-benar dijalankan
// sistem (trace orchestrator, QA, memori, skill, sitasi), diringkas
// bahasa sehari-hari untuk timeline klien. Ini BUKAN rantai pikir
// internal model dan tidak pernah mengarang langkah yang tidak terjadi:
// setiap langkah berasal dari fakta run yang diteruskan pemanggil.

export interface ThinkingSummaryStep {
  title: string;
  detail: string;
  kind: 'intent' | 'context' | 'tool' | 'compose';
}

export interface ThinkingSummary {
  summary: string;
  steps: ThinkingSummaryStep[];
}

export interface ThinkingSummaryFacts {
  tierLabel: string;
  trace?: Array<{ agent: string; action: string; status: string; durationMs?: number }>;
  qaApproved?: boolean;
  qaNotes?: string[];
  usedMemoryCount?: number;
  appliedSkillName?: string | null;
  citationsCount?: number;
}

const AGENT_TITLE: Record<string, { title: string; kind: ThinkingSummaryStep['kind'] }> = {
  'Intent Analyst': { title: 'Memahami permintaan', kind: 'intent' },
  'Planner': { title: 'Menyusun rencana langkah', kind: 'intent' },
  'Memory & Context Agent': { title: 'Memakai konteks dan memori', kind: 'context' },
  'Research Agent': { title: 'Menelusuri sumber', kind: 'tool' },
  'Ngobrol Specialist': { title: 'Menyusun jawaban', kind: 'compose' },
  'Studio Engineer': { title: 'Mengerjakan proyek Studio', kind: 'tool' },
  'Voice Interface Agent': { title: 'Menyiapkan jawaban suara', kind: 'compose' },
  'Orchestrator': { title: 'Mengatur alur kerja', kind: 'intent' },
  'QA Reviewer': { title: 'Memeriksa hasil', kind: 'compose' },
};

const clean = (value: string): string => value.replace(/\s+/g, ' ').trim();

export function buildThinkingSummary(facts: ThinkingSummaryFacts): ThinkingSummary {
  const steps: ThinkingSummaryStep[] = [];
  const seen = new Set<string>();
  const push = (step: ThinkingSummaryStep) => {
    const key = `${step.title}|${step.detail}`.toLowerCase();
    if (!step.detail || seen.has(key) || steps.length >= 6) return;
    seen.add(key);
    steps.push(step);
  };

  for (const entry of facts.trace ?? []) {
    if (entry.status === 'skipped') continue;
    const mapped = AGENT_TITLE[entry.agent] ?? { title: entry.agent, kind: 'tool' as const };
    const detail = clean(entry.action);
    push({
      title: entry.status === 'failed' ? `${mapped.title} (ada catatan)` : mapped.title,
      detail: detail.length > 220 ? `${detail.slice(0, 217)}…` : detail,
      kind: mapped.kind,
    });
  }

  if ((facts.usedMemoryCount ?? 0) > 0) {
    push({
      title: 'Memakai memori pribadi',
      detail: `${facts.usedMemoryCount} memori relevan yang kamu izinkan ikut dipakai.`,
      kind: 'context',
    });
  }
  if (facts.appliedSkillName) {
    push({
      title: 'Memakai skill pilihanmu',
      detail: `Skill ${facts.appliedSkillName} diterapkan pada jawaban ini.`,
      kind: 'tool',
    });
  }
  if ((facts.citationsCount ?? 0) > 0) {
    push({
      title: 'Merujuk sumber terverifikasi',
      detail: `${facts.citationsCount} sumber relevan dikutip pada jawaban ini.`,
      kind: 'tool',
    });
  }
  // Catatan QA yang belum tampil sebagai langkah trace tetap ditampilkan
  // apa adanya (termasuk pemeriksa tidak tersedia), tidak disembunyikan.
  for (const note of facts.qaNotes ?? []) {
    const detail = clean(note);
    if (steps.some((s) => s.detail.toLowerCase() === detail.toLowerCase())) continue;
    push({ title: 'Memeriksa hasil', detail, kind: 'compose' });
  }
  if (steps.length === 0) {
    push({
      title: 'Menyusun jawaban',
      detail: 'Jawaban disusun langsung tanpa langkah alat tambahan.',
      kind: 'compose',
    });
  }

  const summary = facts.qaApproved === false
    ? `NawakAgent · ${facts.tierLabel} · selesai dengan catatan pemeriksaan`
    : `NawakAgent · ${facts.tierLabel} · ${steps.length} langkah nyata`;
  return { summary, steps };
}
