import React from 'react';

/**
 * Kartu syarat & strength kata sandi — standar tunggal bersama untuk
 * Bottom Sheet "Ubah Kata Sandi" (Profil) dan Form Sign Up (Login).
 * Markup & CSS 100% identik di kedua layar (kelas .nawak-pw-* di index.css),
 * flat solid Material 3.
 */
export interface PasswordStrengthEval {
  len: boolean;
  up: boolean;
  lo: boolean;
  num: boolean;
  sym: boolean;
  score: number;
  label?: string;
}

const SEGMENT_COLORS = ['#E5484D', '#F08C2E', '#F5B544', '#7BC96F', '#30C48D'];

export const PasswordStrengthCard: React.FC<{ evaluation: PasswordStrengthEval }> = ({ evaluation }) => {
  const rules = [
    { ok: evaluation.len, label: 'Minimal 8 karakter' },
    { ok: evaluation.up, label: 'Huruf besar (A–Z)' },
    { ok: evaluation.lo, label: 'Huruf kecil (a–z)' },
    { ok: evaluation.num, label: 'Angka (0–9)' },
    { ok: evaluation.sym, label: 'Simbol (!@#$...)' },
  ];
  return (
    <div className="nawak-pw-card">
      <div
        className="nawak-pw-meter"
        role="img"
        aria-label={`Kekuatan kata sandi: ${evaluation.label ?? ''}, ${evaluation.score} dari 5`}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <i
            key={i}
            className={i < evaluation.score ? 'on' : ''}
            style={
              i < evaluation.score
                ? { background: SEGMENT_COLORS[Math.max(0, evaluation.score - 1)] }
                : undefined
            }
          />
        ))}
      </div>
      <p className="nawak-pw-title">Wajib memenuhi semua syarat:</p>
      <ul className="nawak-pw-checks">
        {rules.map((rule) => (
          <li key={rule.label} className={rule.ok ? 'ok' : ''}>
            <span className="nawak-pw-dot" aria-hidden="true">
              {rule.ok && (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m4.5 12.5 5 5L19.5 7" />
                </svg>
              )}
            </span>
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PasswordStrengthCard;
