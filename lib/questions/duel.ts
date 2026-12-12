import raw from './duel-enem.json';
import { normaliseEnem } from './enem';
import { LOCAL_QUESTIONS } from './local';
import { sample, sampleEvenly, type Rng } from './sample';
import type { EnemArea, Question } from './types';

/**
 * Questions that can be read and answered against a clock: 49 real ENEM items
 * picked by hand (short text, no picture, no long sum) plus the QuizMaster set.
 * The area was corrected on three items that the API files under another one.
 */
export const DUEL_POOL: Question[] = [...raw.map(normaliseEnem).filter((q): q is Question => !!q), ...LOCAL_QUESTIONS];

/** Areas with enough short questions for a whole duel of ten. */
export const DUEL_AREAS: EnemArea[] = ['ciencias-humanas', 'ciencias-natureza', 'matematica'];

export function duelQuestions(area: EnemArea | 'todas', count: number, rng: Rng = Math.random): Question[] {
  return area === 'todas' ? sample(sampleEvenly(DUEL_POOL, q => q.area, count, rng), count, rng) : sample(DUEL_POOL.filter(q => q.area === area), count, rng);
}
