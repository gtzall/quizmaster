import type { BadgeId } from '@/components/cast/data';
import { streak, type Days, type RoundFacts } from './ranking';

export type { BadgeId };

/** What the server knows when a round ends. Names and rules are in components/cast/data.ts. */
export interface BadgeFacts {
  days: Days;
  today: string;
  /** Missed questions answered right when they came back, ever. */
  mended: number;
  /** Areas with a weak round still to be recovered. */
  weak: readonly string[];
  /** Areas answered right this week. */
  areasThisWeek: readonly string[];
  round: RoundFacts;
}

const RECOVER_MIN = 4;
const rate = (v: { correct: number; total: number }) => v.correct / v.total;
const enough = (r: RoundFacts) => Object.entries(r.byArea).filter(([, v]) => v && v.total >= RECOVER_MIN) as [string, { correct: number; total: number }][];

/** Areas where this round went under half. They wait for a comeback. */
export const weakAreas = (r: RoundFacts) => enough(r).filter(([, v]) => rate(v) < 0.5).map(([a]) => a);
export const recoveredAreas = (r: RoundFacts, weak: readonly string[]) => enough(r).filter(([a, v]) => weak.includes(a) && rate(v) >= 0.7).map(([a]) => a);

/** Badges this round earns. "turma-junta" is given when a friend answers a challenge. */
export function earned(f: BadgeFacts): BadgeId[] {
  const { round: r } = f;
  const full = r.answered === r.total;
  const out: BadgeId[] = [];
  if (r.mode === 'prova' && full && r.total >= 10) out.push('primeira-prova');
  if (streak(f.days, f.today) >= 7) out.push('semana-inteira');
  if (recoveredAreas(r, f.weak).length) out.push('virada');
  if (r.robot?.who === 'dificil' && full && r.correct > r.robot.correct) out.push('venceu-nanquim');
  if (r.run >= 10) out.push('dez-seguidas');
  if (f.mended >= 10) out.push('leu-a-explicacao');
  if (f.areasThisWeek.length >= 4) out.push('quatro-areas');
  if (r.mode === 'prova' && r.total >= 45 && full && r.inTime) out.push('no-tempo');
  if (r.answered >= 10 && r.hour >= 5 && r.hour < 7) out.push('antes-da-aula');
  return out;
}
