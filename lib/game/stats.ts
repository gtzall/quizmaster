import type { Attempt, Mode } from '../validation';
import type { AreaScore } from './scoring';

export const MAX_HISTORY = 300;

export interface Stats {
  attempts: number;
  questions: number;
  correct: number;
  byMode: Partial<Record<Mode, number>>;
  byArea: Record<string, AreaScore>;
  duels: { win: number; loss: number; draw: number };
}

export function computeStats(history: readonly Attempt[]): Stats {
  const s: Stats = {
    attempts: 0,
    questions: 0,
    correct: 0,
    byMode: {},
    byArea: {},
    duels: { win: 0, loss: 0, draw: 0 },
  };
  for (const a of history) {
    s.attempts++;
    s.questions += a.total;
    s.correct += a.correct;
    s.byMode[a.mode] = (s.byMode[a.mode] ?? 0) + 1;
    for (const [area, v] of Object.entries(a.byArea ?? {})) {
      const slot = (s.byArea[area] ??= { correct: 0, total: 0 });
      slot.correct += v.correct;
      slot.total += v.total;
      if (v.blank) slot.blank = (slot.blank ?? 0) + v.blank;
    }
    if (a.mode === 'duelo' && a.outcome) s.duels[a.outcome]++;
  }
  return s;
}

/** Union by id, newest first, capped. Used for guest merge and appends. */
export function mergeHistory(
  current: readonly Attempt[],
  incoming: readonly Attempt[]
): Attempt[] {
  const byId = new Map<string, Attempt>();
  for (const a of [...current, ...incoming])
    if (!byId.has(a.id)) byId.set(a.id, a);
  return [...byId.values()]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, MAX_HISTORY);
}
