'use client';

import { useEffect, useState, type RefObject } from 'react';
import { traco, type Jeito } from '@/lib/redacao/caneta';
import type { Lente } from '@/lib/redacao/criterios';
import s from './caneta.module.css';

const JEITO: Record<Lente, Jeito> = { longas: 'onda', tema: 'circulo', primeiras: 'linha', repetidas: 'circulo', final: 'chave' };

/** Goes over every <mark> of the sheet with a pen: what a teacher would circle, underline or bracket. */
export function Caneta({ folha, lente }: { folha: RefObject<HTMLDivElement | null>; lente: Lente }) {
  const [riscos, setRiscos] = useState<string[]>([]);
  useEffect(() => {
    const e = folha.current!;
    const jeito = JEITO[lente];
    const medir = () => {
      const o = e.getBoundingClientRect();
      const caixa = (r: DOMRect) => ({ x: r.left - o.left + e.scrollLeft, y: r.top - o.top + e.scrollTop, l: r.width, a: r.height });
      const marcas = [...e.querySelectorAll('mark')];
      const todas = jeito === 'chave' ? marcas.map(m => m.getBoundingClientRect()) : marcas.flatMap(m => [...m.getClientRects()].filter(r => r.width > 4));
      setRiscos(todas.map((r, i) => traco(jeito, caixa(r), i)));
    };
    // Measures at once, and again when the lines of the sheet break in other places.
    const olha = new ResizeObserver(medir);
    olha.observe(e);
    return () => olha.disconnect();
  }, [folha, lente]);
  return (
    <svg className={s.caneta} aria-hidden='true'>
      {riscos.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={{ animationDelay: `${Math.min(i * 45, 540)}ms` }} />
      ))}
    </svg>
  );
}

/** A box ticked by hand, for the notes beside the sheet. */
export function Quadradinho({ on, contra = false }: { on: boolean; contra?: boolean }) {
  return (
    <svg className={s.quadradinho} viewBox='0 0 28 28' data-contra={contra} aria-hidden='true'>
      <path d='M5.500 7.200C11 6.300 16.500 6.500 21.600 6.800c.5 5.100.3 10-.1 15.300-5.300.5-10.500.4-15.700-.1C5.300 17 5.200 12 5.900 6.300' />
      {on && <path className={s.visto} pathLength={1} d='M9 13.800c1.700 1.500 2.900 3 4 5.200C15.700 12.600 19.500 7 25.500 2.600' />}
    </svg>
  );
}
