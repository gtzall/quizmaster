import type { Redacao } from '../redacao/tipos';
import { getJSON, updateJSON } from './store';

/** Essays of one account, encrypted by the store. The key comes from the session, so an id only ever finds the person's own. */

export interface Guardada {
  rev: number;
  redacao: Redacao;
}
// shortcut: one record per person, rewritten at each save; give each essay its own if the limit has to grow.
export const MAX_REDACOES = 60;
export const chaveDasRedacoes = (uid: string) => `redacoes/${uid}.json`;
export const redacoesDe = async (uid: string) => (await getJSON<{ lista: Guardada[] }>(chaveDasRedacoes(uid)))?.lista ?? [];

export type Salvo = { rev: number } | { conflito: Guardada } | { apagada: true } | { cheio: true };

/** Writes only on top of the revision the browser had. Another one is given back instead, so no text is lost in silence. */
export async function guardarRedacao(uid: string, redacao: Redacao, base: number): Promise<Salvo> {
  let r: Salvo = { apagada: true };
  await updateJSON<{ lista: Guardada[] }>(chaveDasRedacoes(uid), v => {
    const lista = v?.lista ?? [];
    const tem = lista.find(g => g.redacao.id === redacao.id);
    // The same change sent twice: the first answer got lost on the way.
    if (tem?.redacao.mudada === redacao.mudada) return (r = { rev: tem.rev }), null;
    if (tem && tem.rev !== base) return (r = { conflito: tem }), null;
    if (!tem && base) return (r = { apagada: true }), null;
    if (!tem && lista.length >= MAX_REDACOES) return (r = { cheio: true }), null;
    r = { rev: base + 1 };
    return { lista: [{ rev: base + 1, redacao }, ...lista.filter(g => g !== tem)] };
  });
  return r;
}

export const apagarRedacao = (uid: string, id: string) => updateJSON<{ lista: Guardada[] }>(chaveDasRedacoes(uid), v => (v?.lista.some(g => g.redacao.id === id) ? { lista: v.lista.filter(g => g.redacao.id !== id) } : null));
