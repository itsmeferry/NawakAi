import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, Pause, Play, Plus, Trash2, Zap } from 'lucide-react';
import {
  bffClient, hasBffAuthSession, type ScheduledTaskRecord,
} from '../services/bffClient';
import {
  defaultScheduleInput, formatSchedule, isDue, notificationIdFor,
} from '../services/scheduledTasks';
import { notifyScheduledTaskResult } from '../utils/nativeBridge';

/**
 * P4 Tugas Terjadwal di menu Tugas resmi. Jadwal tersimpan di server
 * (pengguna terdaftar; tamu ditolak). Saat jatuh tempo dan aplikasi
 * aktif/dibuka, prompt dijalankan lewat Ngobrol, hasil terakhir disimpan,
 * lalu notifikasi sistem dikirim. Tidak ada janji jalan saat HP mati
 * atau aplikasi ditutup paksa.
 */
export const ScheduledTasksPanel: React.FC = () => {
  const eligible = hasBffAuthSession();
  const [items, setItems] = useState<ScheduledTaskRecord[]>([]);
  const [storage, setStorage] = useState('');
  const [loading, setLoading] = useState(eligible);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [when, setWhen] = useState(() => defaultScheduleInput());
  const [recurrence, setRecurrence] = useState<ScheduledTaskRecord['recurrence']>('daily');
  const [saving, setSaving] = useState(false);
  const runningRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!eligible) return;
    try {
      const out = await bffClient.listScheduledTasks();
      setItems(out.tasks);
      setStorage(out.storage);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat tugas terjadwal.');
    } finally {
      setLoading(false);
    }
  }, [eligible]);

  const execute = useCallback(async (task: ScheduledTaskRecord, force: boolean) => {
    if (runningRef.current.has(task.id)) return;
    runningRef.current.add(task.id);
    try {
      const claimed = await bffClient.claimScheduledTask(task.id, force);
      setItems((prev) => prev.map((t) => t.id === task.id ? claimed.task : t));
      try {
        const answer = await bffClient.chatCompletion({ prompt: claimed.task.prompt });
        const done = await bffClient.completeScheduledTask(task.id, 'completed', answer.text);
        setItems((prev) => prev.map((t) => t.id === task.id ? done.task : t));
        await notifyScheduledTaskResult({
          id: notificationIdFor(task.id),
          title: `Tugas terjadwal selesai: ${task.title}`,
          body: answer.text.replace(/\s+/g, ' ').slice(0, 160),
        });
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Eksekusi gagal.';
        const done = await bffClient.completeScheduledTask(task.id, 'failed', message)
          .catch(() => null);
        if (done) setItems((prev) => prev.map((t) => t.id === task.id ? done.task : t));
        await notifyScheduledTaskResult({
          id: notificationIdFor(task.id),
          title: `Tugas terjadwal gagal: ${task.title}`,
          body: message.slice(0, 160),
        });
      }
    } catch {
      // Belum jatuh tempo / dijeda / sudah diklaim perangkat lain: diam.
    } finally {
      runningRef.current.delete(task.id);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Periksa jatuh tempo saat panel dibuka dan tiap 30 detik selama aktif.
  useEffect(() => {
    if (!eligible) return;
    const tick = () => {
      setItems((prev) => {
        for (const task of prev) if (isDue(task)) void execute(task, false);
        return prev;
      });
    };
    const first = window.setTimeout(tick, 1200);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [eligible, execute]);

  const create = async () => {
    setSaving(true);
    setError('');
    try {
      const out = await bffClient.createScheduledTask({
        title, prompt, recurrence,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta',
        nextRunAt: new Date(when).toISOString(),
        enabled: true,
      });
      setItems((prev) => [out.task, ...prev]);
      setStorage(out.storage);
      setTitle('');
      setPrompt('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan jadwal.');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (task: ScheduledTaskRecord) => {
    try {
      const out = await bffClient.updateScheduledTask(task.id, { enabled: !task.enabled });
      setItems((prev) => prev.map((t) => t.id === task.id ? out.task : t));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah jadwal.');
    }
  };

  const remove = async (task: ScheduledTaskRecord) => {
    try {
      await bffClient.deleteScheduledTask(task.id);
      setItems((prev) => prev.filter((t) => t.id !== task.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus jadwal.');
    }
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: 'var(--md-surface-container-low)',
    color: 'var(--md-on-surface)',
  };
  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--md-surface-container)',
    color: 'var(--md-on-surface)',
  };

  return (
    <section style={cardStyle} className="p-4 sm:p-5 rounded-3xl space-y-3 nawak-card-surface">
      <div className="flex items-start gap-3">
        <span
          style={{ backgroundColor: 'var(--md-primary-container)', color: 'var(--md-on-primary-container)' }}
          className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        >
          <CalendarClock className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base">Tugas Terjadwal</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
            Prompt dijalankan saat jatuh tempo ketika aplikasi aktif atau dibuka lagi,
            hasilnya tersimpan dan dikirim sebagai notifikasi sistem.
            {storage === 'memory' ? ' Penyimpanan server sementara sampai migrasi 021 dijalankan.' : ''}
          </p>
        </div>
      </div>

      {!eligible ? (
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
          Tugas terjadwal hanya untuk akun terdaftar, bukan tamu. Masuk dengan akunmu untuk membuat jadwal.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul, mis. Ringkasan pagi"
              style={inputStyle} className="min-h-[44px] px-3.5 rounded-2xl text-sm outline-none"
            />
            <input
              type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)}
              style={inputStyle} className="min-h-[44px] px-3.5 rounded-2xl text-sm outline-none"
              aria-label="Waktu jadwal"
            />
          </div>
          <textarea
            value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2}
            placeholder="Prompt yang dijalankan, mis. Buatkan ringkasan berita teknologi hari ini"
            style={inputStyle} className="w-full px-3.5 py-3 rounded-2xl text-sm outline-none resize-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            {(['once', 'daily', 'weekly'] as const).map((r) => (
              <button
                key={r} type="button" onClick={() => setRecurrence(r)}
                style={recurrence === r
                  ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                  : { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }}
                className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold m3-pressable"
              >
                {r === 'once' ? 'Sekali' : r === 'daily' ? 'Harian' : 'Mingguan'}
              </button>
            ))}
            <button
              type="button" disabled={saving || !title.trim() || !prompt.trim()} onClick={() => void create()}
              style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
              className="min-h-[40px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 m3-pressable disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> {saving ? 'Menyimpan…' : 'Jadwalkan'}
            </button>
          </div>

          {error && <p role="alert" className="text-sm" style={{ color: 'var(--md-error)' }}>{error}</p>}
          {loading ? (
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">Memuat jadwal…</p>
          ) : items.length === 0 ? (
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
              Belum ada tugas terjadwal.
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((task) => (
                <article
                  key={task.id}
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                  className="p-3.5 rounded-2xl space-y-1.5"
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-semibold text-sm truncate">{task.title}</div>
                      <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                        {task.enabled ? formatSchedule(task) : `Dijeda · ${formatSchedule(task)}`}
                        {task.runCount > 0 ? ` · sudah jalan ${task.runCount}×` : ''}
                      </div>
                    </div>
                    <button
                      type="button" onClick={() => void execute(task, true)}
                      aria-label={`Jalankan sekarang ${task.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center m3-pressable"
                      style={{ backgroundColor: 'var(--md-primary-container)', color: 'var(--md-on-primary-container)' }}
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                    <button
                      type="button" onClick={() => void toggle(task)}
                      aria-label={`${task.enabled ? 'Jeda' : 'Lanjutkan'} ${task.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center m3-pressable"
                      style={{ backgroundColor: 'var(--md-surface-container-highest)', color: 'var(--md-on-surface)' }}
                    >
                      {task.enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      type="button" onClick={() => void remove(task)}
                      aria-label={`Hapus ${task.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center m3-pressable"
                      style={{ backgroundColor: 'var(--md-error-container)', color: 'var(--md-on-error-container)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs line-clamp-2">
                    {task.prompt}
                  </p>
                  {task.lastStatus !== 'never' && (
                    <p className="text-xs">
                      <span className="font-semibold">
                        {task.lastStatus === 'running' ? 'Sedang berjalan…'
                          : task.lastStatus === 'completed' ? 'Hasil terakhir: '
                          : 'Gagal terakhir: '}
                      </span>
                      <span style={{ color: 'var(--md-on-surface-variant)' }} className="line-clamp-3">
                        {task.lastResult}
                      </span>
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
};
