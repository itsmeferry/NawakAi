import React from 'react';
import { Code2, File, FileSpreadsheet, FileText, Image as ImageIcon, X } from 'lucide-react';
import type { AttachmentItem } from '../types/nawakai';
import { attachmentStatusLabel } from '../services/attachmentText';

interface AttachmentPillProps {
  attachment: AttachmentItem;
  onRemove: () => void;
  onPreviewImage?: (name: string, url: string) => void;
  removeLabel?: string;
}

function getFileExtension(name: string): string {
  const parts = name.trim().split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toUpperCase().slice(0, 5);
}

function getFileVisualMeta(attachment: AttachmentItem): {
  badge: string;
  bg: string;
  fg: string;
  icon: React.ReactNode;
} {
  const ext = getFileExtension(attachment.name);
  const lowerExt = ext.toLowerCase();

  if (attachment.type === 'pdf' || lowerExt === 'pdf') {
    return {
      badge: 'PDF',
      bg: 'color-mix(in srgb, #EF4444 16%, var(--md-surface-container-high))',
      fg: '#DC2626',
      icon: <FileText className="w-3.5 h-3.5" />,
    };
  }

  if (['xls', 'xlsx', 'csv', 'ods'].includes(lowerExt)) {
    return {
      badge: ext || 'XLS',
      bg: 'color-mix(in srgb, #10B981 16%, var(--md-surface-container-high))',
      fg: '#059669',
      icon: <FileSpreadsheet className="w-3.5 h-3.5" />,
    };
  }

  if (['doc', 'docx', 'rtf', 'odt', 'txt', 'md'].includes(lowerExt)) {
    return {
      badge: ext || 'DOC',
      bg: 'color-mix(in srgb, #3B82F6 16%, var(--md-surface-container-high))',
      fg: '#2563EB',
      icon: <FileText className="w-3.5 h-3.5" />,
    };
  }

  if (
    attachment.type === 'code' ||
    ['kt', 'ts', 'tsx', 'js', 'jsx', 'json', 'py', 'html', 'css', 'xml', 'yaml', 'yml', 'sh'].includes(
      lowerExt
    )
  ) {
    return {
      badge: ext || 'CODE',
      bg: 'color-mix(in srgb, #F59E0B 18%, var(--md-surface-container-high))',
      fg: '#D97706',
      icon: <Code2 className="w-3.5 h-3.5" />,
    };
  }

  if (attachment.type === 'image') {
    return {
      badge: ext || 'IMG',
      bg: 'var(--md-primary-container)',
      fg: 'var(--md-on-primary-container)',
      icon: <ImageIcon className="w-3.5 h-3.5" />,
    };
  }

  return {
    badge: ext || 'FILE',
    bg: 'var(--md-primary-container)',
    fg: 'var(--md-on-primary-container)',
    icon: <File className="w-3.5 h-3.5" />,
  };
}

export const AttachmentPill: React.FC<AttachmentPillProps> = ({
  attachment,
  onRemove,
  onPreviewImage,
  removeLabel,
}) => {
  const isImageWithPreview = attachment.type === 'image' && Boolean(attachment.previewDataUrl);
  const meta = getFileVisualMeta(attachment);

  return (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="relative inline-flex items-center gap-2 pl-1.5 pr-1.5 py-1 rounded-full border shrink-0 max-w-[232px] shadow-xs"
    >
      {isImageWithPreview ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPreviewImage?.(attachment.name, attachment.previewDataUrl!);
          }}
          className="w-7 h-7 rounded-full overflow-hidden shrink-0 border border-black/10 dark:border-white/10 focus:outline-none"
          aria-label={attachment.name}
        >
          <img
            src={attachment.previewDataUrl}
            alt={attachment.name}
            className="w-full h-full object-cover"
          />
        </button>
      ) : (
        <span
          style={{ backgroundColor: meta.bg, color: meta.fg }}
          className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          {meta.icon}
        </span>
      )}

      <div className="min-w-0 flex flex-col">
        <span className="text-xs font-medium truncate max-w-[140px]">{attachment.name}</span>
        {attachmentStatusLabel(attachment) && (
          <span
            title={attachment.extractionNote}
            style={{
              color:
                attachment.extractionStatus === 'unavailable'
                  ? '#DC2626'
                  : 'var(--md-on-surface-variant)',
            }}
            className="text-[9.5px] leading-tight truncate max-w-[140px]"
          >
            {attachmentStatusLabel(attachment)}
          </span>
        )}
      </div>
      <div className="min-w-0 flex items-center gap-1.5">
        {!isImageWithPreview && (
          <span
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface-variant)',
            }}
            className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-tight shrink-0"
          >
            {meta.badge}
          </span>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onRemove();
        }}
        aria-label={removeLabel || `Hapus ${attachment.name}`}
        style={{
          backgroundColor: 'var(--md-surface-container-highest)',
          color: 'var(--md-on-surface)',
        }}
        className="relative z-20 pointer-events-auto w-7 h-7 min-w-[28px] min-h-[28px] rounded-full inline-flex items-center justify-center shrink-0 hover:opacity-85 active:scale-90 m3-transition touch-manipulation"
      >
        <X className="w-3.5 h-3.5 stroke-[2.2]" />
      </button>
    </div>
  );
};
