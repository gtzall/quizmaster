import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import { Patas } from '@/components/faixa/Faixa';
import s from './etiquetas.module.css';

/** Paper and ink of each label. */
const COR: Record<string, [string, string]> = {
  enem: ['#2430f0', '#fff'],
  ita: ['#7b58f0', '#fff'],
  provao: ['#ff5b45', '#17131c'],
  ime: ['#8fb4ff', '#17131c'],
  encceja: ['#1d7a5f', '#fff'],
  uerj: ['#ffb7a6', '#17131c'],
  fuvest: ['#17131c', '#fff'],
  unicamp: ['#cfc4ff', '#17131c'],
};

export interface Etiqueta {
  id: string;
  nome: string;
  quem: CharacterId;
  n: number;
  de: number;
  ate: number;
}

/** One label per board, stuck over each other, and whoever stands for it holding the edge. */
export function Etiquetas({ bancas }: { bancas: Etiqueta[] }) {
  return (
    <ul className={s.pilha}>
      {bancas.map((b, i) => {
        const [papel, tinta] = COR[b.id] ?? ['#2430f0', '#fff'];
        return (
          <li
            key={b.id}
            style={{ '--p': papel, '--t': tinta, '--i': i } as CSSProperties}
            data-par={i % 2 === 1}
            data-tam={b.nome.length > 9 ? 'g' : b.nome.length > 6 ? 'm' : undefined}
          >
            <Link href={`/provas/${b.id}`}>
              <span className={s.quem}>
                <Character id={b.quem} size='100%' follow />
              </span>
              <span className={s.papel}>
                <b>{b.nome}</b>
                <small>
                  {b.n} provas
                  <i>
                    {b.de} a {b.ate}
                  </i>
                </small>
              </span>
              <Patas
                id={b.quem}
                className={s.patas}
                style={{ '--espera': `${900 + i * 80}ms` } as CSSProperties}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
