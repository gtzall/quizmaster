import type { CSSProperties } from 'react';
import { Badge, Character, type CharacterId } from '@/components/cast';
import { Faixa, Patas } from '@/components/faixa/Faixa';
import s from './palco.module.css';

/** Behind the coral tape, in the order they climb. */
const ATRAS: [CharacterId, string][] = [
  ['nerd', s.nerd],
  ['bruxa', s.bruxa],
  ['tita', s.tita],
];

/** The names of the exams as tapes across the page, and three of the class hanging on the front one. */
export function Palco() {
  return (
    <div className={s.palco} aria-hidden='true'>
      <Faixa className={s.enem}>ENEM</Faixa>
      <Faixa className={s.fuvest} vezes={10}>
        Fuvest
      </Faixa>
      {ATRAS.map(([id, c], i) => (
        <span
          key={id}
          className={`${s.um} ${c}`}
          style={{ '--i': i } as CSSProperties}
        >
          <Character id={id} size='100%' follow />
        </span>
      ))}
      <div className={s.frente}>
        <Faixa className={s.unicamp} vezes={4} volta>
          Unicamp
        </Faixa>
        {ATRAS.map(([id], i) => (
          <Patas
            key={id}
            id={id}
            className={s[`p${i}`]}
            style={{ '--espera': `${1000 + i * 90}ms` } as CSSProperties}
          />
        ))}
        <span className={`${s.selo} ${s.s0}`}>
          <Badge id='dez-seguidas' size='100%' />
        </span>
        <span className={`${s.selo} ${s.s1}`}>
          <Badge id='no-tempo' size='100%' />
        </span>
      </div>
    </div>
  );
}
