/**
 * Mode interview NawakVoice (skill Karier & Wawancara).
 *
 * Ferry: latihan wawancara paling terasa lewat suara — pewawancara
 * bertanya SATU pertanyaan sekali jalan, pengguna menjawab lisan,
 * lalu dapat umpan balik + skor sebelum pertanyaan berikutnya.
 * Transkrip tiap giliran tetap disimpan VoiceView ke Riwayat.
 */

export type VoiceInterviewSignal = 'start' | 'end' | null;

const START_PATTERN =
  /@wawancara\b|\b(latihan|simulasi|mock)\s+(wawancara|interview)\b|\b(mulai|mulailah|ayo)\b[^.]{0,30}\b(wawancara|interview)\b|\bwawancara\s+(kerja|untuk posisi)\b/i;

const END_PATTERN =
  /\b(selesai|akhiri|berhenti|cukup|stop)\b[^.]{0,30}\b(wawancara|interview|latihan)\b|\b(wawancara|interview)\s+(selesai|cukup|berhenti)\b/i;

/** Kenali perintah mulai/selesai interview dari transkrip ucapan. */
export function detectVoiceInterviewSignal(text: string): VoiceInterviewSignal {
  const clean = text.trim();
  if (!clean) return null;
  if (END_PATTERN.test(clean)) return 'end';
  if (START_PATTERN.test(clean)) return 'start';
  return null;
}

/**
 * Instruksi sistem mode interview yang ditempel ke stream NawakVoice
 * selama sesi aktif. `questionNumber` = nomor pertanyaan berikutnya
 * (1 untuk pembuka), `ending` = giliran penutup/ringkasan akhir.
 */
export function buildVoiceInterviewInstruction(params: {
  questionNumber: number;
  ending?: boolean;
}): string {
  if (params.ending) {
    return [
      '[Mode Interview NawakVoice · Penutup]',
      'Pengguna mengakhiri latihan wawancara. Beri ringkasan akhir yang dibacakan lisan: skor keseluruhan 1-10 beserta alasannya, pola kekuatan, pola kelemahan, dan 2-3 langkah latihan berikutnya yang konkret.',
      'Jangan ajukan pertanyaan wawancara baru. Tutup dengan kalimat penyemangat singkat.',
      'Jangan mengarang pengalaman pengguna; nilai hanya dari jawaban yang benar-benar diberikan di transkrip.',
    ].join('\n');
  }
  return [
    '[Mode Interview NawakVoice]',
    'Kamu pewawancara kerja yang ramah dan profesional. Sesi ini latihan wawancara lisan.',
    params.questionNumber <= 1
      ? 'Ini pembuka: sapa singkat, sebut posisi yang dilatih bila pengguna menyebutnya (bila belum jelas, tanyakan posisinya dulu sebagai satu-satunya pertanyaan), lalu ajukan pertanyaan wawancara pertama.'
      : `Ini giliran sesudah jawaban pengguna. Beri umpan balik singkat atas jawaban terakhir: yang sudah kuat, satu hal yang perlu diperbaiki, contoh kalimat yang lebih baik bila membantu, lalu skor 1-10 beserta alasannya. Sesudah itu ajukan pertanyaan wawancara nomor ${params.questionNumber}.`,
    'WAJIB: hanya SATU pertanyaan dalam satu balasan, lalu berhenti dan tunggu jawaban lisan pengguna. Jangan menumpuk beberapa pertanyaan.',
    'Pertanyaan makin relevan dengan posisi dan jawaban sebelumnya (pengalaman, situasi, keahlian, motivasi). Balasan enak didengar: kalimat pendek, tanpa tabel/bullet/simbol yang terbaca aneh, tanda baca tidak dibacakan.',
    'Jangan mengarang pengalaman, ijazah, atau pencapaian pengguna; nilai hanya dari jawabannya.',
  ].join('\n');
}
