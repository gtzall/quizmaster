'use client';

import { useEffect, useRef } from 'react';
import { watch } from '@/components/cast/gaze';
import s from './brand.module.css';
import { EspiaArt } from './Espia';
import { LETTERS, LETTERS_PLACE, NAME_BOX, NAME_STROKE, Q_PLACE } from './letters';

/** The whole name, with the symbol as its first letter. Decoration: whoever uses it gives the name in text. */
export function Wordmark({ className = '', foot = false }: { className?: string; foot?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => watch(ref.current!, true), []);
  return (
    <span ref={ref} className={`${s.name} ${className}`} aria-hidden='true'>
      <svg viewBox={NAME_BOX} preserveAspectRatio={foot ? 'xMidYMax meet' : 'xMinYMid meet'}>
        <g transform={Q_PLACE}>
          <EspiaArt />
        </g>
        <g transform={LETTERS_PLACE} fill='none' stroke='currentColor' strokeWidth={NAME_STROKE} dangerouslySetInnerHTML={{ __html: LETTERS }} />
      </svg>
    </span>
  );
}
