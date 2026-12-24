import Link from 'next/link';
import { Favoritar } from '@/components/favoritos/Favoritar';
import { caminho, limiteDe, tempo, type Ficha } from '@/lib/acervo/folha';
import { chaveDe } from '@/lib/favoritos';
import s from './catalogo.module.css';

export type Andamento =
  { marcadas: number } | { certas: number; total: number } | null;

/** One exam in a list. Says how it is done before you open it. */
export function Cartao({
  p,
  sigla,
  andamento = null,
}: {
  p: Ficha;
  sigla?: string;
  andamento?: Andamento;
}) {
  return (
    <div className={s.caixa}>
    <Link className={s.cartao} href={caminho(p.id)}>
      <span className={s.ano}>
        {sigla && <small>{sigla}</small>}
        {p.ano}
      </span>
      <span className={s.nome}>
        {p.nome}
        {p.aplicacao && <small>{p.aplicacao}</small>}
      </span>
      <span className={s.fatos}>
        {p.questoes} questões{limiteDe(p) ? `, ${tempo(p.minutos!)}` : ''}
      </span>
      <span className={s.jeito} data-feita={!!andamento}>
        {andamento
          ? 'certas' in andamento
            ? `Feita: ${andamento.certas} de ${andamento.total}`
            : `No meio: ${andamento.marcadas} marcadas`
          : p.aqui
            ? 'Na tela ou no caderno'
            : 'No caderno oficial'}
      </span>
    </Link>
      <Favoritar k={chaveDe('prova', p.id)} nome={`${sigla ?? ''} ${p.ano}, ${p.nome}`.trim()} />
    </div>
  );
}
