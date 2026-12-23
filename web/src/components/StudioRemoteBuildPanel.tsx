import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  History,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import {
  bffClient,
  getBffBaseUrl,
  type BffProjectSnapshot,
  type BffStudioBuild,
  type BffStudioBuildLog,
} from '../services/bffClient';
import type { StudioFile, StudioProject } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';

interface Props {
  project: StudioProject;
  onRestoreFiles?: (files: StudioFile[], label: string) => void;
}

export const StudioRemoteBuildPanel: React.FC<Props> = ({ project, onRestoreFiles }) => {
  const [activeBuild, setActiveBuild] = useState<BffStudioBuild | null>(null);
  const [logs, setLogs] = useState<BffStudioBuildLog[]>([]);
  const [snapshots, setSnapshots] = useState<BffProjectSnapshot[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const loadSnapshots = async () => {
    try {
      const res = await bffClient.listProjectSnapshots(project.id);
      setSnapshots(res.snapshots);
    } catch {
      // Non-blocking when offline
    }
  };

  useEffect(() => {
    setActiveBuild(null);
    setLogs([]);
    void loadSnapshots();
    return () => {
      esRef.current?.close();
      esRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const handleStartBuild = async () => {
    setError(null);
    setBusy(true);
    setLogs([]);
    esRef.current?.close();
    try {
      const { build } = await bffClient.startStudioBuild({
        projectId: project.id,
        projectName: project.name,
        target: project.type,
        files: project.files,
      });
      setActiveBuild(build);
      void loadSnapshots();

      const es = new EventSource(`${getBffBaseUrl()}/studio/builds/${encodeURIComponent(build.id)}/logs`);
      esRef.current = es;
      es.onmessage = (evt) => {
        if (evt.data === '[DONE]') {
          es.close();
          esRef.current = null;
          setBusy(false);
          return;
        }
        try {
          const parsed = JSON.parse(evt.data) as {
            type: 'log' | 'status';
            log?: BffStudioBuildLog;
            build?: BffStudioBuild;
          };
          if (parsed.type === 'log' && parsed.log) {
            setLogs((prev) =>
              prev.some((l) => l.seq === parsed.log!.seq) ? prev : [...prev, parsed.log!]
            );
          } else if (parsed.type === 'status' && parsed.build) {
            setActiveBuild(parsed.build);
            if (['completed', 'failed', 'cancelled'].includes(parsed.build.status)) {
              setBusy(false);
            }
          }
        } catch {
          // Ignore malformed SSE event
        }
      };
      es.onerror = () => {
        es.close();
        esRef.current = null;
        setBusy(false);
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulai build terisolasi.');
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!activeBuild) return;
    try {
      const { build } = await bffClient.cancelStudioBuild(activeBuild.id);
      setActiveBuild(build);
      esRef.current?.close();
      esRef.current = null;
      setBusy(false);
    } catch {
      // Ignore cancel failure
    }
  };

  const handleRollback = async (snap: BffProjectSnapshot) => {
    try {
      const res = await bffClient.rollbackProjectSnapshot(project.id, snap.id);
      onRestoreFiles?.(res.snapshot.files, res.snapshot.label);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengembalikan snapshot.');
    }
  };

  const isRunning = busy || activeBuild?.status === 'running' || activeBuild?.status === 'queued' || activeBuild?.status === 'validating';

  return (
    <div
      style={{
        borderColor: 'var(--md-outline-variant)',
        backgroundColor: 'var(--md-surface-container-low)',
      }}
      className="rounded-2xl border p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <ShieldCheck style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
          <span>Build Terisolasi Jarak Jauh ({project.type.toUpperCase()})</span>
        </div>
        {activeBuild && (
          <span
            style={{
              backgroundColor:
                activeBuild.status === 'completed'
                  ? 'var(--md-success-container)'
                  : activeBuild.status === 'cancelled' || activeBuild.status === 'failed'
                    ? 'var(--md-error-container)'
                    : 'var(--md-primary-container)',
              color:
                activeBuild.status === 'completed'
                  ? 'var(--md-on-success-container)'
                  : activeBuild.status === 'cancelled' || activeBuild.status === 'failed'
                    ? 'var(--md-on-error-container)'
                    : 'var(--md-on-primary-container)',
            }}
            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
          >
            {activeBuild.status} · {activeBuild.progress}%
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleStartBuild()}
          disabled={isRunning}
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 m3-pressable"
        >
          <Play className="w-3.5 h-3.5" />
          Mulai Build Jarak Jauh
        </button>

        {isRunning && activeBuild && (
          <button
            type="button"
            onClick={() => void handleCancel()}
            style={{
              borderColor: 'var(--md-error)',
              color: 'var(--md-error)',
            }}
            className="min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
          >
            <Square className="w-3.5 h-3.5" />
            Batalkan
          </button>
        )}

        {activeBuild?.artifactDownloadUrl && (
          <button
            type="button"
            onClick={() =>
              void downloadArtifactToDevice({
                url: activeBuild.artifactDownloadUrl!,
                fileName: activeBuild.artifactName || 'studio-bundle.json',
                mimeType: 'application/json',
              })
            }
            style={{
              backgroundColor: 'var(--md-secondary-container)',
              color: 'var(--md-on-secondary-container)',
            }}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Artefak ({activeBuild.artifactSizeLabel})
          </button>
        )}
      </div>

      {error && (
        <p style={{ color: 'var(--md-error)' }} className="text-xs font-medium">
          {error}
        </p>
      )}

      {logs.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-lowest)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="rounded-xl border p-3 font-mono text-[11px] space-y-1 max-h-44 overflow-y-auto"
        >
          {logs.map((l) => (
            <div
              key={l.seq}
              style={{
                color:
                  l.level === 'error'
                    ? 'var(--md-error)'
                    : l.level === 'warn'
                      ? 'var(--md-warning)'
                      : l.level === 'success'
                        ? 'var(--md-success)'
                        : 'var(--md-on-surface)',
              }}
            >
              [{l.stage}] {l.message}
            </div>
          ))}
        </div>
      )}

      {snapshots.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="flex items-center gap-1.5 text-[11px] font-semibold"
          >
            <History className="w-3.5 h-3.5" />
            <span>Snapshot Versi &amp; Rollback ({snapshots.length})</span>
          </div>
          <div className="space-y-1">
            {snapshots.slice(0, 3).map((snap) => (
              <div
                key={snap.id}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{snap.label}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
                    {snap.fileCount} file · {snap.id}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRollback(snap)}
                  style={{ color: 'var(--md-primary)' }}
                  className="text-xs font-semibold inline-flex items-center gap-1 shrink-0 hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rollback
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
