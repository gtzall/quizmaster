import { normaliseEnem } from './enem';
import raw from './explicadas.json';
import type { Question } from './types';

/** An explanation as it was written: steps to the right answer, then why each other option is wrong. */
export interface Explanation {
  passos: string[];
  /** One reason for every wrong option, by letter. */
  erradas: Record<string, string>;
  /** The most tempting wrong option, shown to whoever got it right or did not answer. */
  engana: string;
  /** Something only a person can check, such as the printed exam. Shown to the owner. */
  conferir?: string;
}

/**
 * Real questions with an explanation written for this site. The INEP
 * publishes only the key. The file keeps question and explanation together; what
 * the owner changes in /admin/explicacoes is stored apart and wins over it.
 * Server only: it is too much text for the browser.
 */
export const EXPLAINED: Question[] = raw.map(q => normaliseEnem(q)!);

/** By question id, whatever exam it came from. */
export const WRITTEN: ReadonlyMap<string, Explanation> = new Map(
  raw.map((q, i) => {
    const { passos, erradas, engana, conferir }: Omit<Explanation, 'erradas'> & { erradas: object } = q.explicacao;
    return [EXPLAINED[i].id, { passos, erradas: { ...erradas } as Record<string, string>, engana, conferir }];
  })
);

/** One paragraph per line: the steps, then the option this person marked. */
export const tell = (e: Explanation, marked: string | null): string => [...e.passos, (marked && e.erradas[marked]) || e.erradas[e.engana]].filter(Boolean).join('\n');

const PART = 10;
/** After these the file goes on with the rest of the duel, which no longer mixes the areas. */
const FIRST = 4;
/** The first rounds of a newcomer: ten questions, in the order of the file, which mixes the areas. */
export const explainedPart = (n: number): Question[] => n < FIRST ? EXPLAINED.slice(n * PART, (n + 1) * PART) : [];
