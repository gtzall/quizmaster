import type { Area, Question } from '../questions/types';

export type Answers = ReadonlyArray<number | null>;

export interface AreaScore {
  correct: number;
  total: number;
  /** Left without an answer, inside `total`. Missing when there was none. */
  blank?: number;
}

export interface ExamResult {
  total: number;
  correct: number;
  unanswered: number;
  byArea: Partial<Record<Area, AreaScore>>;
}

export function scoreExam(
  questions: readonly Question[],
  answers: Answers
): ExamResult {
  const byArea: Partial<Record<Area, AreaScore>> = {};
  let correct = 0;
  let unanswered = 0;
  questions.forEach((q, i) => {
    const a = answers[i] ?? null;
    const slot = (byArea[q.area] ??= { correct: 0, total: 0 });
    slot.total++;
    if (a === null) {
      unanswered++;
      slot.blank = (slot.blank ?? 0) + 1;
    }
    else if (a === q.correct) {
      correct++;
      slot.correct++;
    }
  });
  return { total: questions.length, correct, unanswered, byArea };
}

export const percent = (correct: number, total: number) =>
  total ? Math.round((correct / total) * 100) : 0;

/**
 * Seconds per question in Prova ENEM, from the real exam: day 2 (Natureza and
 * Matemática) is 5 h for 90 questions; day 1 is 5 h 30 for 90 questions plus
 * the essay, and we reserve 1 h 00 for the essay.
 */
export const SECONDS_PER_QUESTION: Record<Area, number> = {
  'ciencias-natureza': 200,
  matematica: 200,
  linguagens: 180,
  'ciencias-humanas': 180,
  geral: 180,
};

export function examDurationSeconds(questions: readonly Question[]): number {
  return questions.reduce((s, q) => s + SECONDS_PER_QUESTION[q.area], 0);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
