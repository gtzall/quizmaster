'use client';

import Link from 'next/link';
import { paint } from '@/lib/client/cast';
import { useRedacao } from '@/lib/client/redacoes';
import { linhasDe } from '@/lib/redacao/linhas';
import { quantasLinhas, total } from '@/lib/redacao/regras';
import s from './naProva.module.css';
import { Pagina } from './Pagina';
import { linkDa } from './Pronta';

/** The essay beside the result of the exam it was written in. The two numbers never meet. */
export function NaProva({ id }: { id: string }) {
  const { redacao: r } = useRedacao(id);
  if (r === undefined) return <div className={`skel ${s.espera}`} />;
  if (!r) return <p className='note'>Não achei a redação desta prova. Ela foi apagada ou está em outra conta.</p>;
  const n = quantasLinhas(r) ?? 0;
  const branco = r.estado === 'escrevendo';
  return (
    <section className={s.cartao} style={paint('pombo')} aria-labelledby='redacao'>
      <div className={s.folha}>
        <Pagina linhas={r.modo === 'papel' ? [] : linhasDe(r.texto, r.letra)} cabe={r.letra} contadas={r.modo === 'papel' ? n : 0} />
      </div>
      <div>
        <h2 id='redacao'>{branco ? 'A redação ficou em branco.' : r.estado === 'feita' ? `Redação: ${total(r)} de 1000, na sua avaliação.` : 'Redação entregue. Falta você ler como quem corrige.'}</h2>
        <p>
          {branco
            ? 'Na prova, folha em branco é zero. Dá para escrever agora, com o mesmo tema.'
            : `${n} ${n === 1 ? 'linha' : 'linhas'}${r.modo === 'tela' ? ', pela estimativa' : ''}. Ela tem nota própria, dada por você, e não muda os acertos do cartão.`}
        </p>
        <Link className={`btn ${r.estado === 'feita' ? 'soft' : ''}`} href={linkDa(id)}>
          {branco ? 'Escrever agora' : r.estado === 'feita' ? 'Abrir a redação' : 'Revisar a redação'}
        </Link>
      </div>
    </section>
  );
}
