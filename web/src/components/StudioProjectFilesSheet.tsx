// P1 Berkas Proyek NawakStudio: sheet Berkas Proyek yang sudah ada,
// ditambah tab Perubahan / Versi / Perbaikan / Build yang terhubung
// route server C1-C3b. Bukan panel terpisah, bukan gimmick:
// - Berkas: editor lokal seperti sebelumnya + cari teks di server.
// - Perubahan: diff berkas lokal vs proyek di server, simpan revisi.
// - Versi: snapshot server + pulihkan (rollback) ke proyek lokal.
// - Perbaikan: patch terstruktur, pratinjau diff server, setujui/tolak;
//   job gagal diperbaiki lewat route repair (maks. 3 iterasi).
// - Build: antrean job worker terisolasi; tanpa worker status jujur
//   waiting_worker dan kuota tidak dipotong, tidak ada build di Render.
// Tamu ditolak server; berkas lokal tetap bisa dibuka dan diedit.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  FileCode2,
  FileDiff,
  Hammer,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Undo2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  bffClient,
  type CodingQuotaStatus,
  type StructuredPatchInput,
  type StudioFileDiff,
  type StudioJobRecord,
  type StudioWorkspaceRecord,
  type StudioWorkspaceSnapshot,
} from '../services/bffClient';
import {
  STUDIO_JOB_STATUS_LABEL,
  STUDIO_WORKSPACE_MAP_KEY,
  diffStudioFiles,
  findAdoptableWorkspace,
  isStudioAuthBlockedError,
  isEmptyDiff,
  isTerminalJobStatus,
  parseWorkspaceMap,
  studioFilesErrorMessage,
} from '../services/studioProjectFiles';
import type { StudioProject } from '../types/nawakai';

type FilesTab = 'berkas' | 'perubahan' | 'versi' | 'perbaikan' | 'build';

const TABS: Array<{ id: FilesTab; label: string; icon: React.ReactNode }> = [
  { id: 'berkas', label: 'Berkas', icon: <FileCode2 className="w-3.5 h-3.5" /> },
  { id: 'perubahan', label: 'Perubahan', icon: <FileDiff className="w-3.5 h-3.5" /> },
  { id: 'versi', label: 'Versi', icon: <History className="w-3.5 h-3.5" /> },
  { id: 'perbaikan', label: 'Perbaikan', icon: <Wrench className="w-3.5 h-3.5" /> },
  { id: 'build', label: 'Build', icon: <Hammer className="w-3.5 h-3.5" /> },
];

interface StudioProjectFilesSheetProps {
  project: StudioProject;
  onUpdateFile: (projectId: string, filePath: string, content: string) => void;
  onReplaceFiles: (
    projectId: string,
    files: Array<{ path: string; language: string; content: string }>
  ) => void;
  onAddFileRequest: () => void;
  onClose: () => void;
  onToast: (message: string) => void;
}

function readWorkspaceMap(): Record<string, string> {
  try {
    return parseWorkspaceMap(localStorage.getItem(STUDIO_WORKSPACE_MAP_KEY));
  } catch {
    return {};
  }
}

function writeWorkspaceMap(projectId: string, workspaceId: string | null): void {
  try {
    const map = readWorkspaceMap();
    if (workspaceId) map[projectId] = workspaceId;
    else delete map[projectId];
    localStorage.setItem(STUDIO_WORKSPACE_MAP_KEY, JSON.stringify(map));
  } catch {
    // Pemetaan hanya pemulihan; kegagalan simpan tidak memblokir sheet.
  }
}

const DiffList: React.FC<{ diff: StudioFileDiff; emptyText: string }> = ({ diff, emptyText }) => {
  if (isEmptyDiff(diff)) {
    return <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>{emptyText}</p>;
  }
  const rows: Array<{ label: string; paths: string[] }> = [
    { label: 'Ditambah', paths: diff.added },
    { label: 'Diubah', paths: diff.changed },
    { label: 'Dihapus', paths: diff.removed },
  ];
  return (
    <div className="space-y-2">
      {rows
        .filter((r) => r.paths.length > 0)
        .map((r) => (
          <div key={r.label}>
            <div className="text-[11px] font-semibold mb-1">{r.label} ({r.paths.length})</div>
            {r.paths.map((p) => (
              <div key={p} className="text-xs font-mono break-all py-0.5">{p}</div>
            ))}
          </div>
        ))}
    </div>
  );
};

export const StudioProjectFilesSheet: React.FC<StudioProjectFilesSheetProps> = ({
  project,
  onUpdateFile,
  onReplaceFiles,
  onAddFileRequest,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<FilesTab>('berkas');
  const [selectedFilePath, setSelectedFilePath] = useState(project.files[0]?.path ?? '');
  const [workspace, setWorkspace] = useState<StudioWorkspaceRecord | null>(null);
  const [quota, setQuota] = useState<CodingQuotaStatus | null>(null);
  const [storage, setStorage] = useState<'supabase' | 'memory' | null>(null);
  const [snapshots, setSnapshots] = useState<StudioWorkspaceSnapshot[]>([]);
  const [jobs, setJobs] = useState<StudioJobRecord[]>([]);
  const [workerConfigured, setWorkerConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [authBlocked, setAuthBlocked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<Array<{ path: string; line: number; text: string }> | null>(null);
  const [versionLabel, setVersionLabel] = useState('');
  const [rollbackTarget, setRollbackTarget] = useState<StudioWorkspaceSnapshot | null>(null);
  const [patchPath, setPatchPath] = useState(project.files[0]?.path ?? '');
  const [patchSummary, setPatchSummary] = useState('');
  const [patchFind, setPatchFind] = useState('');
  const [patchReplace, setPatchReplace] = useState('');
  const [patchPreview, setPatchPreview] = useState<{
    summary: string;
    diff: StudioFileDiff;
    commandsExecuted: boolean;
  } | null>(null);
  const projectRef = useRef(project);
  projectRef.current = project;

  const activeFile = project.files.find((f) => f.path === selectedFilePath) ?? project.files[0];
  const localDiff = useMemo(
    () => (workspace ? diffStudioFiles(workspace.files, project.files) : null),
    [workspace, project.files]
  );
  const workspaceJobs = useMemo(
    () => (workspace ? jobs.filter((j) => j.workspaceId === workspace.id) : []),
    [jobs, workspace]
  );
  const latestJob = workspaceJobs[0] ?? null;
  const failedJob = workspaceJobs.find((j) => j.status === 'failed') ?? null;

  const refreshServerState = useCallback(async (workspaceId: string) => {
    const [wsOut, snapOut, jobOut] = await Promise.all([
      bffClient.getStudioWorkspace(workspaceId),
      bffClient.listStudioWorkspaceSnapshots(workspaceId),
      bffClient.listStudioJobs(),
    ]);
    setWorkspace(wsOut.workspace);
    setQuota(wsOut.quota);
    setSnapshots(snapOut.snapshots);
    setJobs(jobOut.jobs);
    setWorkerConfigured(jobOut.workerConfigured);
  }, []);

  // Muat pemetaan proyek lokal -> proyek di server saat sheet dibuka.
  // Tidak menyimpan ke server otomatis: impor memotong kuota coding,
  // jadi hanya atas ketukan eksplisit pengguna.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const mappedId = readWorkspaceMap()[projectRef.current.id];
        if (mappedId) {
          try {
            await refreshServerState(mappedId);
            if (!cancelled) setLoading(false);
            return;
          } catch {
            writeWorkspaceMap(projectRef.current.id, null);
          }
        }
        const list = await bffClient.listStudioWorkspaces();
        if (cancelled) return;
        setQuota(list.quota);
        setStorage(list.storage);
        const adoptable = findAdoptableWorkspace(
          list.workspaces,
          projectRef.current.name,
          projectRef.current.files
        );
        if (adoptable) {
          writeWorkspaceMap(projectRef.current.id, adoptable.id);
          await refreshServerState(adoptable.id);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthBlocked(isStudioAuthBlockedError(err));
          setError(studioFilesErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshServerState]);

  useEffect(() => {
    if (workspace && workspace.files.length > 0 && !workspace.files.some((f) => f.path === patchPath)) {
      setPatchPath(workspace.files[0].path);
      setPatchPreview(null);
    }
  }, [workspace, patchPath]);

  // Polling job aktif: event worker tampil tanpa memuat ulang sheet.
  useEffect(() => {
    if (!latestJob || isTerminalJobStatus(latestJob.status)) return;
    const timer = window.setInterval(async () => {
      try {
        const out = await bffClient.getStudioJob(latestJob.id);
        setJobs((prev) => prev.map((j) => (j.id === out.job.id ? out.job : j)));
      } catch {
        // Polling gagal diam-diam; status terakhir tetap ditampilkan jujur.
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [latestJob]);

  const runBusy = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(studioFilesErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const connectWorkspace = () =>
    runBusy('connect', async () => {
      const out = await bffClient.importStudioWorkspace({
        name: project.name,
        files: project.files,
      });
      writeWorkspaceMap(project.id, out.workspace.id);
      setStorage(out.storage);
      setQuota(out.quota);
      await refreshServerState(out.workspace.id);
      onToast('Proyek tersimpan di server NawakAi.');
    });

  const saveRevision = (label: string) =>
    runBusy('save', async () => {
      if (!workspace) return;
      const out = await bffClient.saveStudioWorkspaceRevision(workspace.id, {
        files: project.files,
        label: label.trim() || 'Revisi dari Berkas Proyek',
      });
      setStorage(out.storage);
      setVersionLabel('');
      await refreshServerState(workspace.id);
      onToast('Perubahan tersimpan sebagai versi baru di server.');
    });

  const doRollback = (snapshot: StudioWorkspaceSnapshot) =>
    runBusy('rollback', async () => {
      if (!workspace) return;
      const out = await bffClient.rollbackStudioWorkspace(workspace.id, snapshot.id);
      onReplaceFiles(project.id, out.workspace.files);
      setSelectedFilePath(out.workspace.files[0]?.path ?? '');
      setRollbackTarget(null);
      await refreshServerState(workspace.id);
      onToast(`Versi "${snapshot.label}" dipulihkan ke proyek.`);
    });

  const buildPatch = (): StructuredPatchInput => ({
    summary: patchSummary.trim() || `Perbaikan ${patchPath}`,
    files: [{ path: patchPath, action: 'patch', find: patchFind, replace: patchReplace }],
    commands: [],
  });

  const hasUnsavedLocalChanges = Boolean(localDiff && !isEmptyDiff(localDiff));

  const previewPatch = () =>
    runBusy('patch-preview', async () => {
      if (!workspace) return;
      if (hasUnsavedLocalChanges) {
        setError('Simpan perubahan lokal dulu di tab Perubahan, agar perbaikan server tidak menimpa editanmu.');
        return;
      }
      if (!patchPath || !patchFind) {
        setError('Pilih berkas dan isi teks yang dicari persis.');
        return;
      }
      const out = await bffClient.previewStudioPatch(workspace.id, buildPatch());
      setPatchPreview(out);
    });

  const applyPatch = () =>
    runBusy('patch-apply', async () => {
      if (!workspace || !patchPreview) return;
      if (failedJob) {
        const out = await bffClient.repairStudioJob(failedJob.id, buildPatch());
        await refreshServerState(workspace.id);
        const wsOut = await bffClient.getStudioWorkspace(workspace.id);
        onReplaceFiles(project.id, wsOut.workspace.files);
        setPatchPreview(null);
        onToast(
          `Perbaikan iterasi ${out.iteration}/${out.maxIterations} diterapkan; job cek ulang ${STUDIO_JOB_STATUS_LABEL[out.recheckJob.status]}.`
        );
        setTab('build');
        return;
      }
      const out = await bffClient.applyStudioPatch(workspace.id, buildPatch());
      onReplaceFiles(project.id, out.workspace.files);
      setPatchPreview(null);
      await refreshServerState(workspace.id);
      onToast('Perbaikan diterapkan dan tersimpan sebagai versi baru.');
    });

  const enqueueBuild = () =>
    runBusy('build', async () => {
      if (!workspace) return;
      if (hasUnsavedLocalChanges) {
        setError('Simpan perubahan lokal dulu di tab Perubahan, agar build memakai berkas terbaru.');
        return;
      }
      const out = await bffClient.enqueueStudioJob(workspace.id);
      setWorkerConfigured(out.workerConfigured);
      setJobs((prev) => [out.job, ...prev.filter((j) => j.id !== out.job.id)]);
      onToast(
        out.workerConfigured
          ? 'Job build masuk antrean worker terisolasi.'
          : 'Menunggu worker terisolasi; build belum dijalankan dan kuota tidak dipotong.'
      );
    });

  const cancelBuild = (job: StudioJobRecord) =>
    runBusy('cancel', async () => {
      const out = await bffClient.cancelStudioJob(job.id);
      setJobs((prev) => prev.map((j) => (j.id === out.job.id ? out.job : j)));
    });

  const doSearch = () =>
    runBusy('search', async () => {
      if (!workspace) return;
      const out = await bffClient.searchStudioWorkspace(workspace.id, searchQuery.trim());
      setSearchHits(out.hits);
    });

  const connectPanel = authBlocked ? (
    <div className="p-4 space-y-3">
      <p className="text-xs leading-relaxed" style={{ color: 'var(--md-on-surface-variant)' }}>
        Masuk dengan akun terdaftar dulu untuk menyimpan proyek ini ke server NawakAi, agar
        perubahan, versi, perbaikan, dan build tersimpan dan bisa dipulihkan. Berkas lokal
        tetap bisa dibuka dan diedit di HP ini.
      </p>
    </div>
  ) : (
    <div className="p-4 space-y-3">
      <p className="text-xs leading-relaxed" style={{ color: 'var(--md-on-surface-variant)' }}>
        Proyek ini baru tersimpan di HP ini. Simpan sekali ke server NawakAi agar perubahan,
        versi, perbaikan, dan build tersimpan dan bisa dipulihkan. Menyimpan memakai 1 dari
        kuota coding 5 aksi per hari.
      </p>
      <button
        type="button"
        disabled={busy === 'connect'}
        onClick={connectWorkspace}
        style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
        className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
      >
        {busy === 'connect' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
        <span>Simpan proyek ke server NawakAi</span>
      </button>
    </div>
  );

  const quotaLine = quota ? (
    <div className="px-4 py-2 text-[11px]" style={{ color: 'var(--md-on-surface-variant)' }}>
      Kuota coding hari ini: {quota.used}/{quota.limit} aksi
      {storage === 'memory' ? ' · penyimpanan server sementara (memory)' : ''}
      {workspace ? ' · proyek tersimpan di server' : ''}
    </div>
  ) : null;

  return (
    <div
      style={{
        backgroundColor: 'var(--md-surface)',
        color: 'var(--md-on-surface)',
        borderColor: 'var(--md-outline-variant)',
      }}
      className="w-full max-w-2xl h-[78vh] rounded-t-[28px] border-t flex flex-col overflow-hidden"
    >
      <div
        style={{ borderColor: 'var(--md-outline-variant)' }}
        className="px-4 py-3 border-b flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 font-display font-semibold text-sm">
          <Code2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
          <span>Berkas Proyek ({project.files.length})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onAddFileRequest}
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>File</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-b"
        style={{ borderColor: 'var(--md-outline-variant)' }}
        role="tablist"
        aria-label="Berkas Proyek"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              style={
                active
                  ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                  : {
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="h-8 px-2 rounded-full text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1 shrink-0"
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {quotaLine}
      {error && !authBlocked && tab !== 'berkas' && (
        <div className="px-4 py-2 text-xs" style={{ color: 'var(--md-error)' }} role="alert">
          {error}
        </div>
      )}
      {loading && tab !== 'berkas' && (
        <div className="p-4 text-xs inline-flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memuat proyek di server…
        </div>
      )}

      {tab === 'berkas' && (
        <>
          <div
            className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-b"
            style={{ borderColor: 'var(--md-outline-variant)' }}
          >
            {project.files.map((f) => {
              const active = activeFile?.path === f.path;
              return (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedFilePath(f.path)}
                  style={
                    active
                      ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                      : {
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface-variant)',
                        }
                  }
                  className="px-3 py-1.5 rounded-full text-xs font-mono whitespace-nowrap inline-flex items-center gap-1.5 shrink-0"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>{f.path}</span>
                </button>
              );
            })}
          </div>
          {workspace && (
            <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--md-outline-variant)' }}>
              <div className="flex gap-1.5">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari teks di proyek server…"
                  className="flex-1 h-8 px-3 rounded-full text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    color: 'var(--md-on-surface)',
                  }}
                />
                <button
                  type="button"
                  disabled={busy === 'search' || searchQuery.trim().length < 2}
                  onClick={doSearch}
                  className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    color: 'var(--md-on-surface)',
                  }}
                >
                  <Search className="w-3.5 h-3.5" /> Cari
                </button>
              </div>
              {searchHits !== null && (
                <div className="mt-2 max-h-28 overflow-y-auto space-y-1">
                  {searchHits.length === 0 && (
                    <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                      Tidak ada hasil di proyek server.
                    </p>
                  )}
                  {searchHits.map((hit, i) => (
                    <button
                      key={`${hit.path}-${hit.line}-${i}`}
                      type="button"
                      onClick={() => setSelectedFilePath(hit.path)}
                      className="block w-full text-left text-xs font-mono break-all"
                    >
                      {hit.path}:{hit.line} — {hit.text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeFile && (
            <textarea
              enterKeyHint="enter"
              value={activeFile.content}
              onChange={(e) => onUpdateFile(project.id, activeFile.path, e.target.value)}
              style={{
                backgroundColor: 'var(--md-surface-container-lowest)',
                color: 'var(--md-on-surface)',
              }}
              className="flex-1 w-full p-4 font-mono text-xs leading-relaxed resize-none focus:outline-none"
            />
          )}
        </>
      )}

      {tab === 'perubahan' && !loading && (
        <div className="flex-1 overflow-y-auto">
          {!workspace ? (
            connectPanel
          ) : (
            <div className="p-4 space-y-3">
              <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                Perbedaan berkas lokal di HP ini dibanding proyek tersimpan di server terakhir.
              </p>
              {localDiff && (
                <DiffList diff={localDiff} emptyText="Tidak ada perubahan. Berkas lokal sama dengan server." />
              )}
              <button
                type="button"
                disabled={busy === 'save' || !localDiff || isEmptyDiff(localDiff)}
                onClick={() => saveRevision('Revisi dari Berkas Proyek')}
                style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {busy === 'save' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>Simpan perubahan ke server</span>
              </button>
              <p className="text-[11px]" style={{ color: 'var(--md-on-surface-variant)' }}>
                Menyimpan memakai 1 kuota coding dan membuat versi baru yang bisa dipulihkan.
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'versi' && !loading && (
        <div className="flex-1 overflow-y-auto">
          {!workspace ? (
            connectPanel
          ) : (
            <div className="p-4 space-y-3">
              <div className="flex gap-1.5">
                <input
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="Nama versi sekarang, mis. Sebelum ubah tema"
                  className="flex-1 h-9 px-3 rounded-full text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    color: 'var(--md-on-surface)',
                  }}
                />
                <button
                  type="button"
                  disabled={busy === 'save'}
                  onClick={() => saveRevision(versionLabel || 'Versi manual')}
                  style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                  className="h-9 px-3 rounded-full text-xs font-semibold disabled:opacity-60"
                >
                  Simpan versi
                </button>
              </div>
              {snapshots.length === 0 && (
                <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  Belum ada versi tersimpan di server.
                </p>
              )}
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-2xl p-3 space-y-1"
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                >
                  <div className="text-xs font-semibold">{snap.label}</div>
                  <div className="text-[11px]" style={{ color: 'var(--md-on-surface-variant)' }}>
                    {new Date(snap.createdAt).toLocaleString('id-ID')} · {snap.files.length} berkas
                  </div>
                  <div className="text-[11px] font-semibold">Banding berkas lokal sekarang:</div>
                  <DiffList
                    diff={diffStudioFiles(snap.files, project.files)}
                    emptyText="Sama dengan berkas lokal sekarang."
                  />
                  {rollbackTarget?.id === snap.id ? (
                    <div className="space-y-1.5 pt-1">
                      {hasUnsavedLocalChanges && (
                        <p className="text-[11px]" style={{ color: 'var(--md-error)' }}>
                          Perubahan lokal belum tersimpan akan diganti isi versi ini.
                        </p>
                      )}
                      <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busy === 'rollback'}
                        onClick={() => doRollback(snap)}
                        style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                        className="h-8 px-3 rounded-full text-xs font-semibold disabled:opacity-60"
                      >
                        Ya, pulihkan versi ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setRollbackTarget(null)}
                        className="h-8 px-3 rounded-full text-xs font-semibold nawak-row-interactive"
                      >
                        Batal
                      </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRollbackTarget(snap)}
                      className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 nawak-row-interactive"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> Pulihkan versi ini
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'perbaikan' && !loading && (
        <div className="flex-1 overflow-y-auto">
          {!workspace ? (
            connectPanel
          ) : (
            <div className="p-4 space-y-3">
              {failedJob && (
                <div
                  className="rounded-2xl p-3 text-xs space-y-1"
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                >
                  <div className="font-semibold">Job build terakhir gagal ({failedJob.errorCode ?? 'worker_failed'})</div>
                  {failedJob.events
                    .filter((e) => e.level === 'error')
                    .slice(-3)
                    .map((e) => (
                      <div key={e.seq} className="font-mono break-all">{e.message}</div>
                    ))}
                  <p style={{ color: 'var(--md-on-surface-variant)' }}>
                    Perbaikan di bawah diterapkan lewat loop perbaikan server, maks. 3 iterasi,
                    tanpa memotong kuota lagi.
                  </p>
                </div>
              )}
              <label className="block text-[11px] font-semibold">Berkas</label>
              <select
                value={patchPath}
                onChange={(e) => {
                  setPatchPath(e.target.value);
                  setPatchPreview(null);
                }}
                className="w-full h-9 px-3 rounded-full text-xs font-mono focus:outline-none"
                style={{ backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface)' }}
              >
                {workspace.files.map((f) => (
                  <option key={f.path} value={f.path}>{f.path}</option>
                ))}
              </select>
              <input
                value={patchSummary}
                onChange={(e) => setPatchSummary(e.target.value)}
                placeholder="Ringkasan perbaikan"
                className="w-full h-9 px-3 rounded-full text-xs focus:outline-none"
                style={{ backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface)' }}
              />
              <textarea
                value={patchFind}
                onChange={(e) => {
                  setPatchFind(e.target.value);
                  setPatchPreview(null);
                }}
                placeholder="Teks persis yang dicari (wajib cocok satu kali)"
                className="w-full h-20 p-3 rounded-2xl text-xs font-mono resize-none focus:outline-none"
                style={{ backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface)' }}
              />
              <textarea
                value={patchReplace}
                onChange={(e) => {
                  setPatchReplace(e.target.value);
                  setPatchPreview(null);
                }}
                placeholder="Teks pengganti"
                className="w-full h-20 p-3 rounded-2xl text-xs font-mono resize-none focus:outline-none"
                style={{ backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface)' }}
              />
              {!patchPreview ? (
                <button
                  type="button"
                  disabled={busy === 'patch-preview'}
                  onClick={previewPatch}
                  style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                  className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {busy === 'patch-preview' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDiff className="w-3.5 h-3.5" />}
                  <span>Pratinjau perubahan</span>
                </button>
              ) : (
                <div
                  className="rounded-2xl p-3 space-y-2"
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                >
                  <div className="text-xs font-semibold">Menunggu persetujuan: {patchPreview.summary}</div>
                  <DiffList diff={patchPreview.diff} emptyText="Tidak ada berkas berubah." />
                  <p className="text-[11px]" style={{ color: 'var(--md-on-surface-variant)' }}>
                    Perintah tidak dijalankan di server NawakAi; eksekusi hanya di worker terisolasi.
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busy === 'patch-apply'}
                      onClick={applyPatch}
                      style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                      className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {busy === 'patch-apply' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>Setujui &amp; terapkan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPatchPreview(null)}
                      className="h-9 px-4 rounded-full text-xs font-semibold nawak-row-interactive"
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'build' && !loading && (
        <div className="flex-1 overflow-y-auto">
          {!workspace ? (
            connectPanel
          ) : (
            <div className="p-4 space-y-3">
              <p className="text-xs leading-relaxed" style={{ color: 'var(--md-on-surface-variant)' }}>
                {workerConfigured
                  ? 'Build berjalan di worker terisolasi di luar server NawakAi: install, typecheck, test, lalu build.'
                  : 'Worker terisolasi belum terpasang. Job akan berstatus Menunggu worker, build belum dijalankan, dan kuota tidak dipotong.'}
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={busy === 'build' || Boolean(latestJob && !isTerminalJobStatus(latestJob.status))}
                  onClick={enqueueBuild}
                  style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                  className="h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {busy === 'build' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Hammer className="w-3.5 h-3.5" />}
                  <span>Mulai build</span>
                </button>
                <button
                  type="button"
                  onClick={() => runBusy('refresh', async () => refreshServerState(workspace.id))}
                  className="h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 nawak-row-interactive"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Muat ulang
                </button>
              </div>
              {workspaceJobs.length === 0 && (
                <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  Belum ada job build untuk proyek ini.
                </p>
              )}
              {workspaceJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl p-3 space-y-1.5"
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{STUDIO_JOB_STATUS_LABEL[job.status]}</span>
                    <span className="text-[11px] font-mono">{job.id}</span>
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--md-on-surface-variant)' }}>
                    {new Date(job.createdAt).toLocaleString('id-ID')} · langkah: {job.steps.join(', ')}
                    {job.errorCode ? ` · ${job.errorCode}` : ''}
                  </div>
                  {job.events.map((e) => (
                    <div key={e.seq} className="text-[11px] font-mono break-all">
                      [{e.step ?? job.status}] {e.message}
                    </div>
                  ))}
                  {job.previewUrl && (
                    <a
                      href={job.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold underline break-all"
                    >
                      Buka preview build
                    </a>
                  )}
                  {job.screenshotRef && (
                    <div className="text-[11px] font-mono break-all">Screenshot: {job.screenshotRef}</div>
                  )}
                  {!isTerminalJobStatus(job.status) && (
                    <button
                      type="button"
                      disabled={busy === 'cancel'}
                      onClick={() => cancelBuild(job)}
                      className="h-8 px-3 rounded-full text-xs font-semibold nawak-row-interactive disabled:opacity-60"
                    >
                      Batalkan job
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
