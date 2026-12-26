'use client';

import type { CSSProperties } from 'react';
import { Character, type CharacterState } from '@/components/cast';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { NIVEIS, NOME_NIVEL, type Nivel } from '@/lib/questions/nivel';
import s from './nivel.module.css';

/** From the top of the posts to the ground, as they are seen. */
const DE_CIMA = [...NIVEIS].reverse();
const CARA: Record<Nivel, CharacterState> = { facil: 'right', media: 'idle', dificil: 'thinking', 'muito-dificil': 'waiting' };

/**
 * The bar of a high jump, with you under it. The posts are the scale INEP measures questions on, and the bar rests
 * between the same marks that divide the four levels (lib/questions/niveis.ts), so what is seen is the difficulty itself.
 */
export function Sarrafo({ nivel, onChange }: { nivel: Nivel; onChange: (n: Nivel) => void }) {
  const look = useLook();
  const i = NIVEIS.indexOf(nivel);
  return (
    <fieldset className={s.salto} style={{ ...paint(look), '--i': i } as CSSProperties}>
      <legend className='sr-only'>Altura do sarrafo</legend>
      <div className={s.alturas}>
        {DE_CIMA.map(n => (
          <label key={n} data-on={n === nivel}>
            <input type='radio' name='nivel' value={n} checked={n === nivel} onChange={() => onChange(n)} />
            {NOME_NIVEL[n]}
          </label>
        ))}
      </div>
      <div className={s.pista} aria-hidden='true'>
        <span className={s.poste} />
        <span className={s.poste}>
          {['2', '1,25', '0,5'].map(v => (
            <small key={v}>{v}</small>
          ))}
        </span>
        <span className={s.barra} />
        <span className={s.voce}>
          <Character id={look} state={CARA[nivel]} size='100%' look={{ x: -0.1, y: 0.5 - i * 0.5 }} />
        </span>
        <span className={s.colchao} />
      </div>
    </fieldset>
  );
}
