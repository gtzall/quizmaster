import { z } from 'zod';

/** Something marked to come back to: an official exam, a question or a quiz. */
export interface Favorito {
  k: string;
  em: string;
}
export const MAX_FAVORITOS = 300;
export const TIPOS = ['prova', 'questao', 'quiz'] as const;
export type Tipo = (typeof TIPOS)[number];
export const chaveDe = (tipo: Tipo, id: string) => `${tipo}:${id}`;
export const partir = (k: string) => [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)] as [Tipo, string];

/** Two lists as one, newest first. What is in both keeps the first time it was marked. */
export function somar(a: readonly Favorito[], b: readonly Favorito[]): Favorito[] {
  const m = new Map<string, Favorito>();
  for (const f of [...a, ...b]) if (!m.has(f.k) || f.em < m.get(f.k)!.em) m.set(f.k, f);
  return [...m.values()].sort((x, y) => y.em.localeCompare(x.em)).slice(0, MAX_FAVORITOS);
}

const k = z.string().regex(/^(prova:[a-z0-9-]{3,60}|questao:(enem-\d{4}-\d{1,3}(-ingles)?|local-\d{1,3})|quiz:[A-Za-z0-9_-]{16})$/);
export const favoritosSchema = z.object({ por: z.array(z.object({ k, em: z.iso.datetime() })).max(MAX_FAVORITOS).default([]), tirar: z.array(k).max(MAX_FAVORITOS).default([]) });
/** `conta`: also the ones of the account, when there is one. */
export const chavesSchema = z.object({ chaves: z.array(k).max(MAX_FAVORITOS), conta: z.boolean().default(false) });
export const questaoSchema = z.string().regex(/^(enem-\d{4}-\d{1,3}(-ingles)?|local-\d{1,3})$/);
/** Up to here the list is short: every card is big and others are suggested. */
export const POUCOS = 3;

/** How many columns leave the last row full, or the least empty. The first option wins a tie. */
export const melhorGrade = (n: number, opcoes: readonly number[]) => [...opcoes].sort((a, b) => ((a - (n % a)) % a) - ((b - (n % b)) % b))[0];

/** What a favourite looks like on its card. A question never brings its answer. */
export interface QuestaoFavorita {
  id: string;
  sobre: string;
  area: string;
  texto: string;
  letras: string[];
}
