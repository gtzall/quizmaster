import type { BancaId, Bloco, Prova } from './tipos';

/** What the pages know about an exam. The key stays on the server until the sheet is handed in. */
export interface Ficha {
  id: string;
  banca: BancaId;
  ano: number;
  nome: string;
  aplicacao: string | null;
  serie: number | null;
  questoes: number;
  /** Parts of the exam as the board divides it. Empty when it mixes the subjects. */
  blocos: Bloco[];
  de: number;
  letras: number;
  minutos: number | null;
  redacao: boolean;
  dividido: string | null;
  /** ENEM exams whose questions are also inside the site. */
  aqui: boolean;
}

/** One line of the catalogue. */
export const fichaDe = (p: Prova): Ficha => ({
  id: p.id,
  banca: p.banca,
  ano: p.ano,
  nome: p.nome,
  aplicacao: p.aplicacao ?? null,
  serie: p.serie ?? null,
  questoes: p.versoes[0].chave.length,
  blocos: p.blocos,
  de: p.de,
  letras: p.letras,
  minutos: p.minutos,
  redacao: !!p.comRedacao,
  dividido: p.dividido ?? null,
  aqui: /^enem-(2009|201\d|202[0-3])-dia[12]$/.test(p.id),
});

/** Address of an exam: /provas/fuvest/2024-fase1. */
export const caminho = (id: string) => `/provas/${id.slice(0, id.indexOf('-'))}/${id.slice(id.indexOf('-') + 1)}`;
/** Minutes the clock counts down from. None when no official time was found, or when it was shared with something that is not here. */
export const limiteDe = (p: Pick<Ficha, 'minutos' | 'dividido'>) => (p.dividido ? null : p.minutos);
/** What the site takes from the official time when the essay stays out. INEP gives one time for both; /prova uses the same hour. */
const HORA_DA_REDACAO = 60;
/** `redacao`: the essay of the sheet, null without it, undefined in sheets from before there was a choice. */
export const limiteDaFolha = (p: Parameters<typeof limiteDe>[0] & { tema: object | null }, redacao: string | null | undefined) => {
  const m = limiteDe(p);
  return m && p.tema && redacao === null ? m - HORA_DA_REDACAO : m;
};
export const tempo = (min: number) => `${Math.floor(min / 60)}\u00a0h${min % 60 ? `\u00a0${min % 60}\u00a0min` : ''}`;

export interface Item {
  n: number;
  /** What the student marked, or null. */
  marcada: string | null;
  /** The official letter, or `*` for an annulled question. */
  certa: string;
  ok: boolean;
}
export interface Placar {
  nome: string;
  certas: number;
  total: number;
}
export interface Correcao {
  certas: number;
  total: number;
  branco: number;
  anuladas: number;
  blocos: Placar[];
  itens: Item[];
}

export interface Entrega {
  versao: string;
  lingua?: string;
  /** One sign per question of the exam: a letter, or `.` for blank. */
  marcas: string;
  /** Only these numbers, when the student goes over the ones they missed. */
  so?: number[];
}

/**
 * Corrects a sheet against the official key. Annulled questions follow the board: a point for everyone, or out of the
 * count. Returns null when the sheet does not belong to this exam.
 */
export function corrigir(p: Prova, e: Entrega): Correcao | null {
  const v = p.versoes.find(v => v.nome === e.versao);
  const lingua = v?.linguas && (e.lingua ? v.linguas[e.lingua] : undefined);
  if (!v || e.marcas.length !== v.chave.length || (v.linguas && !lingua)) return null;
  if ([...e.marcas].some(m => m !== '.' && !'ABCDE'.slice(0, p.letras).includes(m))) return null;
  let aberta = 0;
  const todos = [...v.chave].map((l, i): Item => {
    const certa = l === '.' ? lingua![aberta++] : l;
    const marcada = e.marcas[i] === '.' ? null : e.marcas[i];
    return { n: p.de + i, marcada, certa, ok: certa === '*' ? p.anulada === 'certa' : marcada === certa };
  });
  const itens = e.so ? todos.filter(i => e.so!.includes(i.n)) : todos;
  const conta = (lista: Item[]) => lista.filter(i => i.certa !== '*' || p.anulada === 'certa');
  const placar = (nome: string, lista: Item[]): Placar => ({ nome, certas: lista.filter(i => i.ok).length, total: conta(lista).length });
  const geral = placar('', itens);
  return {
    certas: geral.certas,
    total: geral.total,
    branco: itens.filter(i => !i.marcada && i.certa !== '*').length,
    anuladas: itens.filter(i => i.certa === '*').length,
    blocos: p.blocos.map(b => placar(b.nome, itens.filter(i => i.n >= b.de && i.n <= b.ate))).filter(b => b.total),
    itens,
  };
}

/** A finished sheet in the history. */
export interface Feita {
  /** Made by the browser when the sheet opens, so sending twice counts once. */
  id: string;
  prova: string;
  versao: string;
  certas: number;
  total: number;
  ms: number;
  em: string;
  /** Every number without the point, the blank ones too. */
  erradas: number[];
  /** Which of them were left blank. Missing in what was handed in before 24 December 2026. */
  vazias?: number[];
}
/** What goes to the history from a corrected sheet: the numbers without the point, and which of those were blank. */
export const faltaram = (itens: readonly Item[]) => {
  const sem = itens.filter(i => !i.ok && i.certa !== '*');
  return { erradas: sem.map(i => i.n), vazias: sem.filter(i => !i.marcada).map(i => i.n) };
};
export const MAX_FEITAS = 200;
export function juntar(a: readonly Feita[], b: readonly Feita[]): Feita[] {
  const porId = new Map([...b, ...a].map(f => [f.id, f]));
  return [...porId.values()].sort((x, y) => y.em.localeCompare(x.em)).slice(0, MAX_FEITAS);
}
