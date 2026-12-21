'use client';

import { useEffect, useState } from 'react';
import { Character, type CharacterState, type Look } from '@/components/caststub';
import { useLook } from '@/lib/client/look';
import s from './runner.module.css';

/** Where the eyes go for an alternative: down the list, towards the text. */
export const lookAtOption = (i: number | null, n: number): Look => (i === null ? { x: -0.7, y: 0.3 } : { x: -0.6, y: 0.1 + (0.9 * i) / Math.max(1, n - 1) });

/** Your character on the edge of the sheet, following the round. It dozes off when nothing happens. */
export function Buddy({ state, look, size = 104 }: { state: CharacterState; look?: Look; size?: number }) {
  const id = useLook();
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 75_000);
    };
    wake();
    const events = ['pointermove', 'keydown', 'scroll', 'touchstart'] as const;
    for (const e of events) window.addEventListener(e, wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const e of events) window.removeEventListener(e, wake);
    };
  }, []);
  return (
    <span className={s.buddy} data-state={state}>
      <Character id={id} state={idle && state === 'thinking' ? 'asleep' : state} look={look ?? 'left'} size={size} />
    </span>
  );
}

const STROKES = ['M7 4 6 30', 'M14 3 13.5 31', 'M21 4 21 30', 'M28 3 28.6 31', 'M1 25 35 8'];

/** Right answers in a row, counted in pencil tally marks. Each one is pressed harder. */
export function Tally({ n, broken }: { n: number; broken: boolean }) {
  if (n < 2) return null;
  const groups = Array.from({ length: Math.ceil(n / 5) }, (_, g) => Math.min(5, n - g * 5));
  return (
    <span className={s.tally} data-broken={broken}>
      <span className='sr-only'>{broken ? `A sequência parou em ${n}.` : `${n} certas seguidas.`}</span>
      {groups.map((count, g) => (
        <svg key={g} viewBox='0 0 36 34' aria-hidden='true'>
          {STROKES.slice(0, count).map((d, i) => (
            <path key={d} d={d} pathLength={1} style={{ strokeWidth: Math.min(5.4, 2 + (g * 5 + i) * 0.38) }} />
          ))}
        </svg>
      ))}
    </span>
  );
}
