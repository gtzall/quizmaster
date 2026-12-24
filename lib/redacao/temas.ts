import dados from './temas.json';
import type { Tema } from './tipos';

export const TEMAS: readonly Tema[] = dados;
export const temaDe = (id: string) => TEMAS.find(t => t.id === id) ?? null;
export const temaDaProva = (prova: string) => TEMAS.find(t => t.provas.includes(prova)) ?? null;
/** The booklet open on the essay. */
export const propostaDe = (t: Pick<Tema, 'url' | 'pagina'>) => `${t.url}#page=${t.pagina}`;
export const nomeDoTema = (t: Pick<Tema, 'ano' | 'aplicacao'>) => `ENEM ${t.ano}${t.aplicacao ? `, ${t.aplicacao}` : ''}`;
