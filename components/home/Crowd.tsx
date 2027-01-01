'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Character, type CastId, CAST } from '@/components/cast';
import { setLook } from '@/lib/client/look';
import s from './home.module.css';

/** Who stands where: width, left edge and lift, on a stage 1440 wide. */
const PLACES: [CastId, number, number, number][] = [
  ['skatista', 300, -40, 0],
  ['pombo', 290, 150, 22],
  ['gotica', 320, 310, -4],
  ['nerd', 300, 500, 26],
  ['bruxa', 340, 650, -2],
  ['caramelo', 310, 850, 24],
  ['descolado', 315, 1010, -2],
  ['estilosa', 330, 1190, 10],
];
const nameOf = (id: CastId) => CAST.find(c => c.id === id)!.name;

/** The class at the foot of the page, all eyes on the pointer. Tap someone and that is you. */
export function Crowd() {
  const [picked, setPicked] = useState<CastId | null>(null);
  const [cheer, setCheer] = useState<CastId | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className={s.crowd} role='group' aria-label='Escolha quem é você na turma'>
      {PLACES.map(([id, w, x, y], i) => (
        <button
          key={id}
          type='button'
          className={s.one}
          aria-pressed={picked === id}
          aria-label={nameOf(id)}
          style={{ '--w': w, '--x': x, '--y': y, '--i': i } as CSSProperties}
          onClick={() => {
            setLook(id);
            setPicked(id);
            setCheer(id);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCheer(null), 1500);
          }}
        >
          {picked === id && <span className={s.you}>Você</span>}
          <Character id={id} size='100%' follow state={cheer === id ? 'right' : undefined} />
        </button>
      ))}
    </div>
  );
}
