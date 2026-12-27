'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { watch } from '@/components/cast/gaze';
import type { CharacterState } from '@/components/cast';
import s from './brand.module.css';
import { BODY, EYES } from './shape';

/** The brand: a Q that glances at the next desk. The body never changes, the eyes carry every state. */
export function EspiaArt({ state = 'idle' }: { state?: CharacterState }) {
  const closed = state === 'asleep' ? 'q11 9 22 0' : state === 'right' || state === 'winner' ? 'q11 -19 22 0' : null;
  return (
    <>
      <path d={BODY} fill='currentColor' />
      {EYES.map((x, i) => {
        if (closed) return <path key={x} d={`M${x - 11} ${state === 'asleep' ? 47 : 53}${closed}`} fill='none' stroke='var(--eye, #fff)' strokeWidth={8} strokeLinecap='round' />;
        const lid = state === 'wrong' ? 30 : state === 'waiting' ? (i ? 28 : 38) : 40;
        return (
          <g key={x} className={s.eye}>
            <path d={`M${x - 15.5} ${lid}H${x + 15.5}V48A15.5 15.5 0 0 1 ${x - 15.5} 48Z`} fill='var(--eye, #fff)' />
            <circle className={s.pupil} cx={x} cy={Math.max(lid + 8, 48)} r={7.6} fill='currentColor' />
          </g>
        );
      })}
    </>
  );
}

export function Espia({ state = 'idle', size = 96, className = '' }: { state?: CharacterState; size?: number | string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => watch(ref.current!, true), []);
  return (
    <span ref={ref} className={`${s.espia} ${className}`} style={{ width: size } as CSSProperties} data-state={state} aria-hidden='true'>
      <svg viewBox='3 2 101 98'>
        <EspiaArt state={state} />
      </svg>
    </span>
  );
}
