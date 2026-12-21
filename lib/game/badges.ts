import { streak, type Days, type RoundFacts } from './ranking';

/** Every badge is a real study habit, checked on the server when a round ends. */
export const BADGE_IDS = ['primeira-prova', 'gabarito', 'semana-inteira', 'virada', 'venceu-nanquim', 'cem-certas', 'quatro-areas', 'folego', 'chamou-a-turma', 'volta-por-cima'] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

export interface BadgeFacts {
  days: Days;
  today: string;
  /** Right answers that counted, ever. */
  hits: number;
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

/** Badges this round earns. "chamou-a-turma" is given when a friend answers a challenge. */
export function earned(f: BadgeFacts): BadgeId[] {
  const { round: r } = f;
  const full = r.answered === r.total;
  const out: BadgeId[] = [];
  if (r.mode === 'prova' && r.answered >= 10) out.push('primeira-prova');
  if (r.total >= 10 && r.correct === r.total) out.push('gabarito');
  if (streak(f.days, f.today) >= 7) out.push('semana-inteira');
  if (recoveredAreas(r, f.weak).length) out.push('virada');
  if (r.robot?.who === 'dificil' && full && r.correct > r.robot.correct) out.push('venceu-nanquim');
  if (f.hits >= 100) out.push('cem-certas');
  if (f.areasThisWeek.length >= 4) out.push('quatro-areas');
  if (r.mode === 'prova' && r.total >= 45 && full) out.push('folego');
  // Back after a week or more away.
  const before = Object.keys(f.days).filter(d => d < f.today).sort().at(-1);
  if (before && (Date.parse(f.today) - Date.parse(before)) / 86_400_000 >= 7) out.push('volta-por-cima');
  return out;
}

