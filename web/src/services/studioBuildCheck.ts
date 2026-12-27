import { classifyStudioProjectKind, validateStudioOutput } from './timeline';
import type { StudioFile, StudioProjectType } from '../types/nawakai';

export interface StudioBuildCheckResult {
  ok: boolean;
  issues: string[];
  checkedFiles: number;
  /** Ringkasan jujur untuk log/toast. */
  summary: string;
}

const JS_LANGS = new Set(['js', 'javascript', 'mjs', 'cjs']);
const JSON_LANGS = new Set(['json', 'jsonc']);

/**
 * Pemeriksaan Build Check Studio yang nyata (bukan simulasi timer):
 * validasi struktur output per jenis proyek + parse sintaks berkas
 * JavaScript/JSON. Ini pemeriksaan lokal struktur & sintaks — bukan
 * build penuh (build APK tetap lewat Remote CI).
 */
export function runStudioBuildCheck(project: {
  type: StudioProjectType;
  goal: string;
  files: StudioFile[];
}): StudioBuildCheckResult {
  const files = project.files ?? [];
  const issues: string[] = [];

  if (files.length === 0) {
    issues.push('Proyek belum punya berkas kode untuk diperiksa.');
  }

  const seenPaths = new Set<string>();
  for (const f of files) {
    const key = f.path.trim().toLowerCase();
    if (!key) issues.push('Ada berkas tanpa path.');
    else if (seenPaths.has(key)) issues.push(`Path berkas duplikat: ${f.path}.`);
    seenPaths.add(key);
    if (!f.content.trim()) issues.push(`Isi ${f.path} kosong.`);

    const lang = (f.language || '').toLowerCase();
    const ext = key.split('.').pop() ?? '';
    if (JS_LANGS.has(lang) || JS_LANGS.has(ext)) {
      try {
        // Parse sintaks saja (Function constructor tidak menjalankan isi).
        // eslint-disable-next-line no-new-func
        new Function(f.content);
      } catch (err) {
        issues.push(`Sintaks JavaScript ${f.path} bermasalah: ${(err as Error).message}`);
      }
    }
    if (JSON_LANGS.has(lang) || ext === 'json') {
      try {
        JSON.parse(f.content);
      } catch (err) {
        issues.push(`JSON ${f.path} tidak valid: ${(err as Error).message}`);
      }
    }
  }

  if (files.length > 0) {
    const kind = classifyStudioProjectKind(
      project.goal,
      files.map((f) => ({ path: f.path, lang: f.language }))
    );
    issues.push(
      ...validateStudioOutput(
        kind,
        files.map((f) => ({ path: f.path, lang: f.language, content: f.content }))
      )
    );
  }

  const unique = [...new Set(issues)];
  const ok = unique.length === 0;
  return {
    ok,
    issues: unique,
    checkedFiles: files.length,
    summary: ok
      ? `Pemeriksaan struktur & sintaks lokal lolos untuk ${files.length} berkas (bukan build penuh; build APK lewat Remote CI).`
      : `Pemeriksaan struktur & sintaks lokal menemukan ${unique.length} masalah pada ${files.length} berkas.`,
  };
}
