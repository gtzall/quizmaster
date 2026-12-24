import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Character } from '@/components/cast';
import { INFO } from '@/lib/acervo/bancas';
import { PROVAS } from '@/lib/acervo/provas';
import { paint } from '@/lib/client/cast';
import s from './colecao.module.css';

/** Every board as a column of the ranking. One bubble is one exam, so the heights are the real numbers. A phone starts with the tallest. */
export function Colecao() {
  const bancas = INFO.map(b => ({ ...b, n: PROVAS.filter(p => p.banca === b.id).length })).sort((a, b) => a.n - b.n);
  const anos = PROVAS.map(p => p.ano);
  return (
    <section className={s.cena} aria-labelledby='colecao'>
      <div className={`wrap ${s.fala}`}>
        <h2 id='colecao'>A prova que você vai fazer está aqui.</h2>
        <div>
          <p>
            {PROVAS.length} provas oficiais de {bancas.length} bancas, de {Math.min(...anos)} a {Math.max(...anos)}. Você lê no caderno da banca, marca no cartão e a correção sai na hora.
          </p>
          <div className='row'>
            <Link className='btn' href='/provas'>
              Achar a minha prova
            </Link>
            <Link className='btn soft' href='/provas/plano'>
              Montar um plano
            </Link>
          </div>
        </div>
      </div>
      <ul className={s.colunas}>
        {bancas.map(b => (
          <li key={b.id} data-warm style={{ ...paint(b.quem), '--n': b.n } as CSSProperties}>
            <Link href={`/provas/${b.id}`} aria-label={`${b.nome}, ${b.n} provas`}>
              <span className={s.quem}>
                <Character id={b.quem} size='100%' follow />
              </span>
              <span className={s.coluna}>
                <span className={s.placa}>{b.nome.split(' ')[0]}</span>
                <b>{b.n}</b>
                <span className={s.bolhas} style={{ '--cheias': Math.floor(b.n / 5), '--resto': b.n % 5 } as CSSProperties} aria-hidden='true'>
                  <i />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
