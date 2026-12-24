import type { BancaId, Prova } from './tipos';
import encceja from './dados/encceja.json';
import enem from './dados/enem.json';
import fuvest from './dados/fuvest.json';
import ime from './dados/ime.json';
import ita from './dados/ita.json';
import provao from './dados/provao.json';
import uerj from './dados/uerj.json';
import unicamp from './dados/unicamp.json';

/** The whole collection. Server only: it carries every key and weighs far more than a page needs. */
export const PROVAS = [enem, provao, ita, fuvest, unicamp, ime, uerj, encceja].flat() as Prova[];

const porId = new Map(PROVAS.map(p => [p.id, p]));
export const provaDe = (id: string) => porId.get(id);
export const daBanca = (banca: BancaId) => PROVAS.filter(p => p.banca === banca);
