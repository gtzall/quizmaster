import { corrigir, juntar, type Entrega, type Feita } from '../acervo/folha';
import type { Prova } from '../acervo/tipos';
import { readCode } from './classes';
import { newCode, stamp, stampOk } from './crypto';
import { getPlayer } from './players';
import { all, type Pool } from './pool';
import { getJSON, list, putJSON, updateJSON } from './store';

/** Answer sheets of official exams: the history of an account and the challenge between friends. No points come from here. */

const chave = (uid: string) => `folhas/${uid}.json`;
export const folhasDe = async (uid: string) => (await getJSON<{ feitas: Feita[] }>(chave(uid)))?.feitas ?? [];
export const guardar = async (uid: string, novas: Feita[]) => (await updateJSON<{ feitas: Feita[] }>(chave(uid), v => ({ feitas: juntar(v?.feitas ?? [], novas) })))!.feitas;
export const chaveDasFolhas = chave;

const DIAS = 60;
const MAX = 30;
export interface Participante {
  /** The sheet it came from. */
  id: string;
  uid: string | null;
  nick: string | null;
  look: string;
  certas: number;
  total: number;
  ms: number;
}
export interface DesafioDeProva {
  code: string;
  prova: string;
  em: string;
  gente: Participante[];
}
export const PREFIXO = 'desafios-prova/';
const doDesafio = (code: string) => `${PREFIXO}${code}.json`;

export const passe = (code: string) => stamp(`desafio-prova.${code}`);
export const passeOk = (code: string, p: string | null) => !!p && stampOk(`desafio-prova.${code}`, p);

export async function lerDesafio(cru: string): Promise<DesafioDeProva | null> {
  const code = readCode(cru);
  const d = code ? await getJSON<DesafioDeProva>(doDesafio(code)) : null;
  return d && Date.now() - Date.parse(d.em) < DIAS * 86_400_000 ? d : null;
}

/** The score is worked out here from the marks; the browser never says how many it got right. */
export async function participante(p: Prova, e: Entrega, quem: { id: string; uid: string | null; look: string; ms: number }): Promise<Participante | null> {
  const c = corrigir(p, { ...e, so: undefined });
  if (!c) return null;
  const jogador = quem.uid ? await getPlayer(quem.uid) : null;
  return { id: quem.id, uid: quem.uid, nick: jogador?.nick ?? null, look: jogador?.nick ? jogador.look : quem.look, certas: c.certas, total: c.total, ms: quem.ms };
}

export async function criarDesafio(prova: string, primeiro: Participante): Promise<DesafioDeProva | null> {
  const d: DesafioDeProva = { code: newCode(), prova, em: new Date().toISOString(), gente: [primeiro] };
  return (await putJSON(doDesafio(d.code), d, { createOnly: true, ttlDays: DIAS })) ? d : null;
}

/** First sheet of each person counts. A full challenge stays as it is. */
export const entrarNoDesafio = (code: string, p: Participante) =>
  updateJSON<DesafioDeProva>(doDesafio(code), d => (d && d.gente.length < MAX && !d.gente.some(g => g.id === p.id || (!!p.uid && g.uid === p.uid)) ? { ...d, gente: [...d.gente, p] } : null), { ttlDays: DIAS });

export const placarDe = (d: DesafioDeProva, uid: string | null, folha: string | null) =>
  d.gente.map(({ id, uid: u, ...g }) => ({ ...g, voce: id === folha || (!!uid && u === uid) })).sort((a, b) => b.certas / b.total - a.certas / a.total || a.ms - b.ms);
export type PlacarDoDesafio = ReturnType<typeof placarDe>;

/** Takes a person out of the challenges they were in. The link goes on working for the others. */
export async function sairDosDesafios(uid: string, pool: Pool) {
  const sair = (key: string) => updateJSON<DesafioDeProva>(key, d => (d?.gente.some(g => g.uid === uid) ? { ...d, gente: d.gente.filter(g => g.uid !== uid) } : null), { ttlDays: DIAS });
  await all((await pool(() => list(PREFIXO))).map(key => pool(() => sair(key))));
}
