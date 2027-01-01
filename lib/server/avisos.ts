import { z } from 'zod';
import { provaDe } from '../acervo/provas';
import { MAX_AVISO, MOTIVOS, ONDES, QUESTAO, semContato, type Alvo, type Motivo, type Onde } from '../avisos';
import { dayOf, shiftDay } from '../game/ranking';
import { KNOWN_YEARS } from '../questions/enem';
import { LOCAL_QUESTIONS } from '../questions/local';
import { getQuiz } from './quizzes';
import { getJSON, updateJSON } from './store';

/**
 * Reports of mistakes, one group per question or exam. Nothing here says who wrote: no account, address, browser
 * or time of day, only the day. Everything is capped, so nobody can fill the store.
 */
export interface Grupo {
  /** "questao:enem-2019-12" or "prova:ita-2015-fisica". */
  alvo: string;
  motivos: Partial<Record<Motivo, number>>;
  /** Exam only: "Azul, questão 45", and how many people said it. */
  quais: Record<string, number>;
  textos: { motivo: Motivo; texto: string; em: string }[];
  ondes: Onde[];
  /** Build of the last report. */
  versao: string;
  desde: string;
  ultimo: string;
  resolvido?: string;
  /** Reported again after it was solved. */
  voltou?: true;
}
interface Caixa {
  grupos: Record<string, Grupo>;
  hoje: { dia: string; n: number };
}

const KEY = 'avisos.json';
export const MAX_GRUPOS = 300;
export const MAX_TEXTOS = 10;
const MAX_QUAIS = 40;
/** In all, for the whole site. Beyond it something other than students is writing. */
export const MAX_POR_DIA = 300;
/** Days a report stays after the last time it was made, and after it was solved. */
export const DIAS = 180;
export const DIAS_RESOLVIDO = 30;

const versao = z.string().regex(/^[\w.+-]{1,40}$/);
/** Control characters would only serve to confuse who reads. */
export const limpar = (t: string) => semContato(t.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim());
const comum = { onde: z.enum(Object.keys(ONDES) as [Onde, ...Onde[]]), versao, texto: z.string().trim().max(MAX_AVISO).default('').transform(limpar) };
const motivo = <A extends Alvo>(a: A) => z.enum(Object.keys(MOTIVOS[a]) as [Motivo, ...Motivo[]]);

export const avisoSchema = z.discriminatedUnion('sobre', [
  z.strictObject({ sobre: z.literal('questao'), id: z.string().regex(QUESTAO), motivo: motivo('questao'), ...comum }),
  z.strictObject({ sobre: z.literal('prova'), id: z.string().regex(/^[a-z0-9-]{3,60}$/), motivo: motivo('prova'), versaoDaProva: z.string().max(40).optional(), numero: z.number().int().min(1).max(200).optional(), ...comum }),
]);
export type Aviso = z.infer<typeof avisoSchema>;

/** Whether what was reported is something the site has. Made-up numbers would only take room. */
export async function existe(a: Aviso): Promise<boolean> {
  if (a.sobre === 'prova') {
    const p = provaDe(a.id);
    if (!p || (a.versaoDaProva !== undefined && !p.versoes.some(v => v.nome === a.versaoDaProva))) return false;
    return a.numero === undefined || (a.numero >= p.de && a.numero < p.de + p.versoes[0].chave.length);
  }
  if (a.id.startsWith('local-')) return LOCAL_QUESTIONS.some(q => q.id === a.id);
  if (a.id.startsWith('user-')) return Number(a.id.slice(22)) < ((await getQuiz(a.id.slice(5, 21)))?.questions.length ?? 0);
  const [, ano, n] = a.id.split('-').map(Number);
  return KNOWN_YEARS.includes(ano) && n >= 1 && n <= 180;
}

const vencido = (g: Grupo, hoje: string) => g.ultimo < shiftDay(hoje, -DIAS) || (!!g.resolvido && g.resolvido < shiftDay(hoje, -DIAS_RESOLVIDO));
/** What is past its time goes away, the texts one by one. Gives the same object back when nothing did. */
function arrumar(grupos: Caixa['grupos'], hoje: string): Caixa['grupos'] {
  const ficam = Object.values(grupos).filter(g => !vencido(g, hoje));
  const velho = (t: { em: string }) => t.em < shiftDay(hoje, -DIAS);
  if (ficam.length === Object.keys(grupos).length && !ficam.some(g => g.textos.some(velho))) return grupos;
  return Object.fromEntries(ficam.map(g => [g.alvo, { ...g, textos: g.textos.filter(t => !velho(t)) }]));
}

/** Adds one report to its group. False when the box is full. */
export async function avisar(a: Aviso, agora = Date.now()): Promise<boolean> {
  const dia = dayOf(agora);
  const alvo = `${a.sobre}:${a.id}`;
  let coube = true;
  await updateJSON<Caixa>(
    KEY,
    c => {
      const hoje = c?.hoje.dia === dia ? c.hoje : { dia, n: 0 };
      const grupos = { ...arrumar(c?.grupos ?? {}, dia) };
      const g: Grupo = grupos[alvo] ?? { alvo, motivos: {}, quais: {}, textos: [], ondes: [], versao: a.versao, desde: dia, ultimo: dia };
      coube = hoje.n < MAX_POR_DIA;
      if (!grupos[alvo] && Object.keys(grupos).length >= MAX_GRUPOS) {
        // Room is made with what was already solved, the oldest first. An open one is never thrown away.
        const sai = Object.values(grupos).filter(x => x.resolvido).sort((x, y) => x.resolvido!.localeCompare(y.resolvido!))[0];
        if (sai) delete grupos[sai.alvo];
        else coube = false;
      }
      if (!coube) return null;
      const { resolvido, ...resto } = g;
      const qual = a.sobre === 'prova' && a.numero !== undefined ? [a.versaoDaProva, `questão ${a.numero}`].filter(Boolean).join(', ') : null;
      const quais = qual && (qual in g.quais || Object.keys(g.quais).length < MAX_QUAIS) ? { ...g.quais, [qual]: (g.quais[qual] ?? 0) + 1 } : g.quais;
      grupos[alvo] = {
        ...resto,
        motivos: { ...g.motivos, [a.motivo]: (g.motivos[a.motivo] ?? 0) + 1 },
        quais,
        // The newest ones stay. The count goes on without the text.
        textos: a.texto ? [{ motivo: a.motivo, texto: a.texto, em: dia }, ...g.textos].slice(0, MAX_TEXTOS) : g.textos,
        ondes: [...new Set([...g.ondes, a.onde])],
        versao: a.versao,
        ultimo: dia,
        ...(resolvido ? { voltou: true as const } : {}),
      };
      return { grupos, hoje: { dia, n: hoje.n + 1 } };
    },
    { ttlDays: DIAS }
  );
  return coube;
}

export const quantos = (g: Grupo) => Object.values(g.motivos).reduce((n, x) => n + x, 0);

/** For the owner: open ones first, the most reported on top. What is past its time is not shown. */
export async function lerAvisos(agora = Date.now()): Promise<Grupo[]> {
  const grupos = Object.values(arrumar((await getJSON<Caixa>(KEY))?.grupos ?? {}, dayOf(agora)));
  return grupos.sort((a, b) => Number(!!a.resolvido) - Number(!!b.resolvido) || quantos(b) - quantos(a) || b.ultimo.localeCompare(a.ultimo));
}

export async function varrerAvisos(agora = Date.now()): Promise<void> {
  const dia = dayOf(agora);
  await updateJSON<Caixa>(
    KEY,
    c => {
      const grupos = c && arrumar(c.grupos, dia);
      return c && grupos !== c.grupos ? { ...c, grupos: grupos! } : null;
    },
    { ttlDays: DIAS }
  );
}

export const ACOES = ['resolver', 'reabrir', 'apagar'] as const;
export type Acao = (typeof ACOES)[number];

/** The owner's hand on one group. False when it is not there any more. */
export async function mudarAviso(alvo: string, acao: Acao, agora = Date.now()): Promise<boolean> {
  return !!(await updateJSON<Caixa>(
    KEY,
    c => {
      const g = c && Object.hasOwn(c.grupos, alvo) ? c.grupos[alvo] : null;
      if (!c || !g) return null;
      if (acao === 'apagar') return { ...c, grupos: Object.fromEntries(Object.entries(c.grupos).filter(([k]) => k !== alvo)) };
      // Undefined leaves the field out of the record.
      return { ...c, grupos: { ...c.grupos, [alvo]: acao === 'resolver' ? { ...g, resolvido: dayOf(agora), voltou: undefined } : { ...g, resolvido: undefined } } };
    },
    { ttlDays: DIAS }
  ));
}
