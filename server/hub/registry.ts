// Registry skill yang diekspos ke aplikasi eksternal lewat Hub.
// Skill internal NawakAi (Studio, Clone, dan sejenisnya) sengaja tidak
// didaftarkan di sini: aplikasi lain hanya memakai permukaan aman ini.

export interface HubSkill {
  id: string;
  label: string;
  surface: 'chat' | 'research' | 'documents' | 'tts';
  scopes: string[];
  instruction: string;
}

export const HUB_SKILLS: HubSkill[] = [
  {
    id: 'chat-umum',
    label: 'Chat Umum',
    surface: 'chat',
    scopes: ['chat', 'chat:stream'],
    instruction:
      'Jawab pertanyaan pengguna secara langsung, jernih, dan tepat sasaran dalam bahasa pengguna.',
  },
  {
    id: 'draf-surat-dokumen',
    label: 'Draf Surat & Dokumen',
    surface: 'chat',
    scopes: ['chat', 'chat:stream'],
    instruction:
      'Susun draf surat/dokumen resmi yang santun dan siap salin. Gunakan placeholder kurung siku untuk identitas yang belum diketahui; jangan mengarang nama, nomor, atau tanggal.',
  },
  {
    id: 'ringkasan',
    label: 'Ringkasan',
    surface: 'chat',
    scopes: ['chat', 'chat:stream'],
    instruction:
      'Ringkas materi yang diberikan menjadi poin-poin padat tanpa menambah fakta baru di luar materi.',
  },
  {
    id: 'analisis-tabel',
    label: 'Analisis Tabel',
    surface: 'chat',
    scopes: ['chat', 'chat:stream'],
    instruction:
      'Analisis angka/tabel yang diberikan: sebutkan total, tren, dan anomali yang benar-benar terlihat dari data; jangan mengarang angka di luar data.',
  },
  {
    id: 'dokumen-nota',
    label: 'Ekstraksi Foto Nota',
    surface: 'documents',
    scopes: ['documents'],
    instruction:
      'Baca foto nota menjadi usulan pencatatan kas terstruktur; jangan mengarang nominal, tanggal, atau jenis transaksi.',
  },
  {
    id: 'sapaan-suara',
    label: 'Sapaan Suara',
    surface: 'tts',
    scopes: ['tts'],
    instruction:
      'Susun sapaan suara pendek dari jam, nama, tenant, dan konteks; satu suara penuh per sapaan, teks dan audio selalu cocok.',
  },
  {
    id: 'riset-web',
    label: 'Riset Web',
    surface: 'research',
    scopes: ['research'],
    instruction:
      'Riset web dengan sitasi sumber yang benar-benar ditemukan; bedakan fakta dari sumber dan sintesis.',
  },
];

export const HUB_DEFAULT_SKILL = 'chat-umum';

export function findHubSkill(id: string | undefined): HubSkill | null {
  if (!id) return HUB_SKILLS[0];
  return HUB_SKILLS.find((s) => s.id === id) ?? null;
}

export const HUB_SURFACES = [
  { id: 'chat', label: 'Chat', enabled: true, scopes: ['chat'] },
  { id: 'chat:stream', label: 'Chat Stream', enabled: true, scopes: ['chat:stream'] },
  { id: 'research', label: 'Riset Web', enabled: true, scopes: ['research'] },
  { id: 'actions', label: 'Usulan Aksi Berapproval', enabled: true, scopes: ['actions'] },
  { id: 'image', label: 'Gambar', enabled: false, scopes: ['image'] },
  { id: 'tts', label: 'Suara (TTS)', enabled: true, scopes: ['tts'] },
  { id: 'documents', label: 'Dokumen', enabled: true, scopes: ['documents'] },
  { id: 'agent', label: 'Tugas Agent', enabled: false, scopes: ['agent'] },
] as const;

export function findHubResearchSkill(): HubSkill {
  return HUB_SKILLS.find((s) => s.id === 'riset-web') as HubSkill;
}
