import React, { useRef } from 'react';
import { FileText, FolderOpen, Upload, X } from 'lucide-react';
import { SAMPLE_ATTACHMENTS } from '../lib/nawakStrings';

interface AttachmentModalProps {
  onSelect: (label: string) => void;
  onClose: () => void;
}

export const AttachmentModal: React.FC<AttachmentModalProps> = ({ onSelect, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      const label =
        files.length === 1 ? files[0].name : `${files.length} berkas (${files[0].name})`;
      onSelect(label);
      onClose();
    }
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lampirkan Konteks"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="w-full max-w-sm space-y-3 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--nawak-text)]">Lampirkan Konteks</h2>
            <p className="text-[11px] text-[var(--nawak-text-muted)]">
              Android 17 Scoped Picker &amp; berkas proyek
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] shadow-xs cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          <span>Pilih Berkas dari Perangkat</span>
        </button>

        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-[var(--nawak-text-muted)]">
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Aset Proyek Cepat</span>
          </div>
          {SAMPLE_ATTACHMENTS.map((file) => (
            <button
              key={file}
              type="button"
              onClick={() => {
                onSelect(file);
                onClose();
              }}
              className="flex min-h-[46px] w-full items-center gap-2.5 rounded-[20px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 py-2 text-left text-xs font-medium text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
            >
              <FileText className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
              <span className="truncate">{file}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
