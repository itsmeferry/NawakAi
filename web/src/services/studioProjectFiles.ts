// P1 Berkas Proyek: helper murni sheet Berkas Proyek NawakStudio.
// Diff lokal vs server, pemetaan proyek lokal -> proyek server,
// dan label status job. Tanpa efek samping agar bisa dites unit.
import type {
  StudioFileDiff,
  StudioJobStatus,
  StudioWorkspaceFile,
  StudioWorkspaceRecord,
} from './bffClient';

export const STUDIO_WORKSPACE_MAP_KEY = 'nawakai_studio_workspace_map_v1';

export function diffStudioFiles(
  before: StudioWorkspaceFile[],
  after: StudioWorkspaceFile[]
): StudioFileDiff {
  const b = new Map(before.map((f) => [f.path, f.content]));
  const a = new Map(after.map((f) => [f.path, f.content]));
  return {
    added: [...a.keys()].filter((p) => !b.has(p)),
    removed: [...b.keys()].filter((p) => !a.has(p)),
    changed: [...a.keys()].filter((p) => b.has(p) && b.get(p) !== a.get(p)),
  };
}

export function isEmptyDiff(diff: StudioFileDiff): boolean {
  return diff.added.length === 0 && diff.removed.length === 0 && diff.changed.length === 0;
}

export function parseWorkspaceMap(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Pulihkan pemetaan bila localStorage hilang (ganti perangkat): adopsi
 * hanya bila tepat satu workspace bernama sama DAN himpunan path berkasnya
 * sama persis, supaya proyek lain yang kebetulan senama tidak tertukar.
 */
export function findAdoptableWorkspace(
  workspaces: StudioWorkspaceRecord[],
  projectName: string,
  localFiles: StudioWorkspaceFile[]
): StudioWorkspaceRecord | null {
  const localPaths = new Set(localFiles.map((f) => f.path));
  const matches = workspaces.filter((ws) => {
    if (ws.name !== projectName) return false;
    if (ws.files.length !== localPaths.size) return false;
    return ws.files.every((f) => localPaths.has(f.path));
  });
  return matches.length === 1 ? matches[0] : null;
}

export const STUDIO_JOB_STATUS_LABEL: Record<StudioJobStatus, string> = {
  waiting_worker: 'Menunggu worker',
  queued: 'Dalam antrean',
  running: 'Berjalan di worker',
  checking: 'Memeriksa',
  building: 'Membangun',
  previewing: 'Preview siap',
  repairing: 'Diperbaiki',
  completed: 'Selesai',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
};

export function isTerminalJobStatus(status: StudioJobStatus): boolean {
  return status === 'completed' || status === 'failed' || status === 'cancelled';
}

/** Tamu/belum masuk: panel menampilkan ajakan masuk, bukan tombol simpan. */
export function isStudioAuthBlockedError(error: unknown): boolean {
  const code = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'AUTH_REQUIRED' ||
    code.includes('401') ||
    code.includes('REGISTERED_ONLY') ||
    code.includes('GUEST_NOT_ALLOWED') ||
    code.includes('403')
  );
}

/** Pesan jujur untuk error route Studio; tidak mengarang keberhasilan. */
export function studioFilesErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : String(error ?? '');
  if (code === 'AUTH_REQUIRED' || code.includes('401')) {
    return 'Masuk dengan akun terdaftar dulu untuk menyimpan proyek ke server NawakAi. Berkas lokal tetap bisa dibuka.';
  }
  if (code.includes('REGISTERED_ONLY') || code.includes('GUEST_NOT_ALLOWED') || code.includes('403')) {
    return 'Menyimpan proyek ke server NawakAi hanya untuk akun terdaftar, tamu tidak bisa. Berkas lokal tetap bisa dibuka.';
  }
  if (code.includes('CODING_QUOTA_EXCEEDED') || code.includes('429')) {
    return 'Kuota coding hari ini habis (5 aksi per hari). Coba lagi besok; berkas lokal tidak berubah.';
  }
  if (code.includes('WORKSPACE_NOT_FOUND')) {
    return 'Proyek tersimpan di server tidak ditemukan. Simpan ulang proyek ini ke server NawakAi.';
  }
  if (code.includes('JOB_ALREADY_ACTIVE')) {
    return 'Masih ada job build aktif. Tunggu selesai atau batalkan dulu.';
  }
  if (code.includes('PATCH_CONFLICT')) {
    return 'Perbaikan bentrok: teks yang dicari harus cocok persis satu kali di berkas.';
  }
  if (code.includes('PATCH_INVALID')) {
    return 'Usulan perbaikan tidak valid. Periksa berkas, teks cari, dan teks ganti.';
  }
  if (code.includes('REPAIR_LIMIT_REACHED')) {
    return 'Batas perbaikan 3 iterasi untuk job ini sudah tercapai.';
  }
  if (code.includes('INVALID_FILES')) {
    return 'Berkas proyek melanggar batas server (maks. 100 berkas, 256KB per berkas, 2MB total).';
  }
  return code || 'Gagal menghubungi server NawakAi.';
}
