import { certeza, COMPETENCIAS, ZEROS, type Lente } from './criterios';
import { linhasDe, POUCAS_LINHAS } from './linhas';
import type { Plano, Redacao } from './tipos';

export const NIVEIS = [200, 160, 120, 80, 40, 0] as const;
export const MAX_TEXTO = 6000;
export const MAX_PLANO = 600;
export const PLANO_VAZIO: Plano = { tese: '', arg1: '', arg2: '', proposta: '' };

export const quantasLinhas = (r: Pick<Redacao, 'modo' | 'texto' | 'linhasNoPapel' | 'letra'>) => (r.modo === 'papel' ? r.linhasNoPapel : linhasDe(r.texto, r.letra).length);
/** Nothing was written yet, not even the plan. */
export const vazia = (r: Pick<Redacao, 'texto' | 'plano' | 'estado' | 'linhasNoPapel'>) => r.estado === 'escrevendo' && !r.texto.trim() && !r.linhasNoPapel && Object.values(r.plano).every(p => !p.trim());

/** Few enough lines for a zero. On screen it is an estimate. */
export const poucas = (r: Parameters<typeof quantasLinhas>[0]) => {
  const n = quantasLinhas(r);
  return n !== null && n <= POUCAS_LINHAS;
};
/** Reasons the student marked, plus the lines, that make the whole essay a zero. */
export const zeros = (r: Redacao) => ZEROS.filter(z => (z.id === 'z-linhas' ? poucas(r) : r.sim.includes(z.id)));

/**
 * Points of each competency under the rules of the Cartilha: off to the side of the theme (p. 25) nothing passes
 * 40 in II, III and V, and a proposal against human rights (p. 38) is a zero in V.
 */
export const pontos = (r: Redacao): (number | null)[] =>
  r.notas.map((n, i) => {
    if (n === null) return null;
    if (i === 4 && r.sim.includes('c5-direitos')) return 0;
    return r.sim.includes('c2-tangencia') && [1, 2, 4].includes(i) ? Math.min(n, 40) : n;
  });
/** A full grade with none of its questions ticked, in a competency where nobody asked about it yet. */
export const cheiaSemMarcas = (r: Redacao, i: number) => r.notas[i] === 200 && !r.sim.includes(certeza(i)) && !COMPETENCIAS[i].perguntas.some(q => !q.contra && r.sim.includes(q.id));
/** Level 0 in II is off the theme or not an argumentative text, and that is a zero for the whole essay. */
export const zeroNaII = (r: Redacao) => r.notas[1] === 0;
/** Null until the five are marked. */
export function total(r: Redacao): number | null {
  if (zeros(r).length) return 0;
  const p = pontos(r);
  if (p.some(n => n === null)) return null;
  return zeroNaII(r) ? 0 : p.reduce<number>((a, n) => a + n!, 0);
}

/** What to work on next: the competency with fewer points, the first one on a tie, and the questions it still answers with a no. */
export function proximo(r: Redacao) {
  const p = pontos(r);
  if (p.some(n => n === null)) return null;
  const i = p.indexOf(Math.min(...(p as number[])));
  if (p[i] === 200) return null;
  const c = COMPETENCIAS[i];
  return { i, competencia: c, faltou: c.perguntas.filter(q => !q.contra && !r.sim.includes(q.id)) };
}

/** Pieces of the text worth looking at in each competency. It points, it does not judge. */
export function destacar(texto: string, lente: Lente, tema = ''): { t: string; on: boolean }[][] {
  const paragrafos = texto.split('\n').filter(p => p.trim());
  const palavra = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;
  const so = (w: string) => w.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  /** Without the endings, so "idoso" meets "idosos". */
  const raiz = (w: string) => so(w).slice(0, Math.max(5, so(w).length - 2));
  const porPalavra = (p: string, on: (w: string) => boolean) => {
    const out: { t: string; on: boolean }[] = [];
    let i = 0;
    for (const m of p.matchAll(palavra)) {
      if (!on(m[0])) continue;
      out.push({ t: p.slice(i, m.index), on: false }, { t: m[0], on: true });
      i = m.index + m[0].length;
    }
    return [...out, { t: p.slice(i), on: false }].filter(x => x.t);
  };
  const frases = (p: string) => p.match(/[^.!?]+[.!?]*\s*/g) ?? [p];
  if (lente === 'longas') return paragrafos.map(p => frases(p).map(t => ({ t, on: (t.match(palavra)?.length ?? 0) > 35 })));
  if (lente === 'primeiras') return paragrafos.map(p => frases(p).map((t, i) => ({ t, on: i === 0 })));
  if (lente === 'final') return paragrafos.map((t, i) => [{ t, on: i === paragrafos.length - 1 }]);
  if (lente === 'tema') {
    const chaves = new Set((tema.match(palavra) ?? []).filter(w => w.length > 4 && !/^(sobre|acerca|desafios?|brasil|para)$/i.test(w)).map(raiz));
    return paragrafos.map(p => porPalavra(p, w => chaves.has(raiz(w))));
  }
  const vezes = new Map<string, number>();
  for (const w of texto.match(palavra) ?? []) if (w.length > 5) vezes.set(so(w), (vezes.get(so(w)) ?? 0) + 1);
  return paragrafos.map(p => porPalavra(p, w => (vezes.get(so(w)) ?? 0) > 3));
}

/** Word by word, what stayed, what left and what came in from one version to the next. */
export function comparar(antes: string, depois: string): { t: string; como: 'igual' | 'saiu' | 'entrou' }[] {
  const corta = (t: string) => t.match(/\n+|[^\s]+[^\S\n]*/g) ?? [];
  const a = corta(antes);
  const b = corta(depois);
  const same = (i: number, j: number) => a[i].trim() === b[j].trim();
  const w = b.length + 1;
  const m = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) m[i * w + j] = same(i, j) ? m[(i + 1) * w + j + 1] + 1 : Math.max(m[(i + 1) * w + j], m[i * w + j + 1]);
  const out: ReturnType<typeof comparar> = [];
  const por = (t: string, como: (typeof out)[number]['como']) => {
    const u = out.at(-1);
    if (u?.como === como) u.t += t;
    else out.push({ t, como });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(i, j)) {
      por(b[j++], 'igual');
      i++;
    } else if (j >= b.length || (i < a.length && m[(i + 1) * w + j] >= m[i * w + j + 1])) por(a[i++], 'saiu');
    else por(b[j++], 'entrou');
  }
  return out;
}
