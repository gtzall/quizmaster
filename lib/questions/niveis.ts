import type { Question } from './types';
import inep from './enem-inep.json';
import { NIVEIS, type Nivel } from './nivel';

/**
 * Difficulty of the ENEM questions, from INEP's own item table (ITENS_PROVA, NU_PARAM_B), tied to each
 * question by scripts/acervo/niveis.mjs. Server only: the table does not go to the browser.
 *
 * The cut-offs are fixed: below 0.5, 0.5 to 1.25, 1.25 to 2, and 2 or more. Zero is the ability of the average
 * student of INEP's reference group and one is a standard deviation.
 */
const CORTES = [0.5, 1.25, 2];
const B = inep.b as Record<string, (number | null)[]>;
const CORRECOES = inep.correcoes as Record<string, string>;

export const nivelDe = (b: number): Nivel => NIVEIS[CORTES.filter(c => b >= c).length];

/** Adds the level, and puts right the letters where the question service disagrees with INEP's key. */
export function comInep(q: Question): Question {
  const letra = CORRECOES[q.id];
  const certa = letra ? q.alternatives.findIndex(a => a.letter === letra) : -1;
  const [, ano, n, lingua] = q.id.split('-');
  // Questions of the foreign language come without saying which one, so they get no level.
  const b = lingua || SEM_LINGUA.has(`${ano}-${n}`) ? null : B[ano]?.[Number(n) - 1];
  return { ...q, ...(certa >= 0 ? { correct: certa } : {}), ...(b == null ? {} : { level: nivelDe(b) }) };
}

const SEM_LINGUA = new Set(Object.keys(B).flatMap(ano => [1, 2, 3, 4, 5].map(i => `${ano}-${(Number(ano) >= 2017 ? 0 : 90) + i}`)));
