// Fase 3: payload koreksi user (👎) sebagai kandidat dataset.
// Server tetap memeriksa auth + consent memori opt-in dan meredaksi teks;
// helper ini hanya membatasi ukuran dan menolak payload kosong.
export interface CorrectionPayload {
  prompt: string;
  answer: string;
  rating: 'dislike';
}

export function buildCorrectionPayload(
  prompt: string | undefined,
  answer: string | undefined
): CorrectionPayload | null {
  const p = (prompt ?? '').trim().slice(0, 2000);
  const a = (answer ?? '').trim().slice(0, 4000);
  if (!p || !a) return null;
  return { prompt: p, answer: a, rating: 'dislike' };
}
