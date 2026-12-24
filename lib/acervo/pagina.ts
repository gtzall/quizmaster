import type { ProvaDaPagina } from '@/components/provas/ProvaClient';
import { temaDaProva } from '../redacao/temas';
import { bancaDe } from './bancas';
import { fichaDe } from './folha';
import { podeMostrar } from './molduras';
import type { Prova } from './tipos';

export const tituloDe = (p: Pick<Prova, 'banca' | 'ano' | 'nome'> & { aplicacao?: string | null }) => `${bancaDe(p.banca)!.nome} ${p.ano}, ${p.nome}${p.aplicacao ? `, ${p.aplicacao}` : ''}`;

/** What goes to the browser. Never the key: it comes back only with the correction. */
export function paraPagina(p: Prova): ProvaDaPagina {
  const b = bancaDe(p.banca)!;
  return {
    ...fichaDe(p),
    titulo: tituloDe(p),
    sigla: b.nome,
    tema: temaDaProva(p.id),
    quem: b.quem,
    blocos: p.blocos,
    anulada: p.anulada,
    nota: p.nota ?? null,
    pagina: p.pagina,
    conferidoEm: p.conferidoEm,
    versoes: p.versoes.map(v => ({ nome: v.nome, prova: v.prova, moldura: podeMostrar(v.prova), linguas: v.linguas ? Object.keys(v.linguas) : null })),
  };
}
