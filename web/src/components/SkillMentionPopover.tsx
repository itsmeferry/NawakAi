import React from 'react';
import {
  Brain,
  FileText,
  Film,
  Globe,
  Hammer,
  Image as ImageIcon,
  ListChecks,
  Bot,
  Wand2,
  Briefcase,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { ComposerToolMode } from '../types/nawakai';

export interface MentionSkillItem {
  id: string;
  tag: string;
  label: string;
  description: string;
  toolMode?: ComposerToolMode;
  icon: React.ReactNode;
}

export const NAWAK_MENTION_SKILLS: MentionSkillItem[] = [
  {
    // Tanpa toolMode: memilihnya menyisipkan teks "@Berpikir " ke composer,
    // lalu router Ngobrol + server membaca isyarat Mode Berpikir dari teks itu.
    id: 'mode-berpikir',
    tag: 'Berpikir',
    label: 'Mode Berpikir',
    description: 'Analisis mendalam: bandingkan, hitung, putuskan',
    icon: <Brain className="w-4 h-4" />,
  },
  {
    id: 'riset-web',
    tag: 'RisetWeb',
    label: 'Riset Web',
    description: 'Cari info terbaru & rangkum sumber',
    toolMode: 'research',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    id: 'buat-gambar',
    tag: 'BuatGambar',
    label: 'Buat Gambar',
    description: 'Buat atau sunting ilustrasi visual',
    toolMode: 'image',
    icon: <ImageIcon className="w-4 h-4" />,
  },
  {
    id: 'buat-video',
    tag: 'BuatVideo',
    label: 'Buat Video',
    description: 'Hasilkan klip video AI dari deskripsi',
    toolMode: 'video',
    icon: <Film className="w-4 h-4" />,
  },
  {
    id: 'buat-pdf',
    tag: 'BuatPDF',
    label: 'Buat PDF',
    description: 'Susun dokumen rapi siap unduh',
    toolMode: 'pdf',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'ringkas-dokumen',
    tag: 'RingkasDokumen',
    label: 'Ringkas Dokumen',
    description: 'Pahami poin penting dari teks atau file',
    toolMode: 'summarize',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'studio-builder',
    tag: 'StudioBuilder',
    label: 'Studio Builder',
    description: 'Rakit aplikasi Web, Android, atau Game 2D',
    toolMode: 'studio',
    icon: <Hammer className="w-4 h-4" />,
  },
  {
    id: 'rencana-tugas',
    tag: 'RencanaTugas',
    label: 'Rencana Tugas',
    description: 'Pecah ide menjadi daftar langkah kerja',
    toolMode: 'task_plan',
    icon: <ListChecks className="w-4 h-4" />,
  },
  {
    // Tanpa toolMode: teks "@BuatPrompt " dibaca router server sebagai
    // intent canvas + template nawak-buat-prompt.
    id: 'buat-prompt',
    tag: 'BuatPrompt',
    label: 'Buat Prompt',
    description: 'Susun prompt AI siap pakai dari tujuanmu',
    icon: <Wand2 className="w-4 h-4" />,
  },
  {
    // Tanpa toolMode: teks "@Wawancara " dibaca router server sebagai
    // intent learning + template nawak-karier-wawancara; di NawakVoice
    // ucapan yang sama memulai mode interview suara.
    id: 'wawancara',
    tag: 'Wawancara',
    label: 'Karier & Wawancara',
    description: 'Latihan interview, CV, dan surat lamaran',
    icon: <Briefcase className="w-4 h-4" />,
  },
];

interface SkillMentionPopoverProps {
  query: string;
  onSelect: (skill: MentionSkillItem) => void;
}

export const SkillMentionPopover: React.FC<SkillMentionPopoverProps> = ({
  query,
  onSelect,
}) => {
  const { skills } = useApp();
  const customMentions: MentionSkillItem[] = skills
    .filter((s) => s.enabled !== false && (Boolean(s.handle) || s.id.startsWith('custom-skill-')))
    .map((s) => ({
      id: s.id,
      tag: s.handle || s.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-'),
      label: s.name,
      description: s.shortDescription,
      icon: <Bot className="w-4 h-4" />,
    }));
  const seenTags = new Set(customMentions.map((m) => m.tag.toLowerCase()));
  const mergedMentions = [
    ...customMentions,
    ...NAWAK_MENTION_SKILLS.filter((m) => !seenTags.has(m.tag.toLowerCase())),
  ];

  const q = query.trim().toLowerCase();
  const filtered = mergedMentions.filter(
    (s) =>
      !q ||
      s.tag.toLowerCase().includes(q) ||
      s.label.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
  );

  if (filtered.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Pilih skill NawakAi"
      style={{
        backgroundColor: 'var(--md-surface-container-high)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
        boxShadow: '0 10px 30px -8px rgba(0, 0, 0, 0.28)',
      }}
      className="pointer-events-auto mb-2 w-full rounded-[22px] border p-1.5 max-h-[248px] overflow-y-auto overscroll-contain transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      <div
        style={{ color: 'var(--md-on-surface-variant)' }}
        className="px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide uppercase"
      >
        Skill &amp; Kemampuan
      </div>
      <div className="space-y-0.5">
        {filtered.map((skill) => (
          <button
            key={skill.id}
            type="button"
            role="option"
            aria-selected="false"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onSelect(skill)}
            className="w-full px-3 py-2 rounded-2xl flex items-center gap-3 text-left nawak-row-interactive transition-colors"
          >
            <span
              style={{
                backgroundColor: 'var(--md-primary-container)',
                color: 'var(--md-on-primary-container)',
              }}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
            >
              {skill.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold flex items-center gap-1.5 truncate">
                <span>@{skill.tag}</span>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="font-normal opacity-80"
                >
                  · {skill.label}
                </span>
              </div>
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-[11px] truncate opacity-85"
              >
                {skill.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
