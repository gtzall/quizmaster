import { normaliseEnem } from './enem';
import raw from './explicadas.json';
import type { Question } from './types';

/**
 * Forty real ENEM questions with an explanation written for this site: the steps
 * to the right answer, and why the most tempting wrong one is wrong. The INEP
 * publishes only the key. The file keeps question and explanation together, so
 * a person can read and correct them (/admin/explicacoes shows the same).
 * Server only: it is too much text for the browser.
 */
export const EXPLAINED: Question[] = raw.map(q => normaliseEnem(q)!);

const WHY = new Map(raw.map((q, i) => [EXPLAINED[i].id, [...q.explicacao.passos, q.explicacao.porque].join('\n')]));
/** One paragraph per line. */
export const whyOf = (id: string): string | null => WHY.get(id) ?? null;

const PART = 10;
/** The first rounds of a newcomer: ten questions, in the order of the file, which mixes the areas. */
export const explainedPart = (n: number): Question[] => EXPLAINED.slice(n * PART, (n + 1) * PART);
