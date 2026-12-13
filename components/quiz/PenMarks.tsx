'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * The marks stretch to their box (preserveAspectRatio none) with a
 * non-scaling stroke, so dashes are in screen pixels. We measure the drawn
 * length on screen and animate the dash offset from that length to zero.
 */
function useScreenLength() {
  const ref = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const path = ref.current;
    const m = path?.getScreenCTM();
    if (!path || !m) return;
    const total = path.getTotalLength();
    let len = 0;
    let prev: DOMPoint | null = null;
    for (let i = 0; i <= 48; i++) {
      const p = path.getPointAtLength((total * i) / 48).matrixTransform(m);
      if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    path.style.setProperty('--len', `${Math.ceil(len) + 4}`);
  }, []);
  return ref;
}

/** The teacher's loop in red pen, drawn once when mounted. Fills its parent. */
export function PenCircle({ color = 'var(--red)' }: { color?: string }) {
  const ref = useScreenLength();
  return (
    <svg className='pen-mark' viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden='true'>
      <path ref={ref} d='M7 23C3 10 38 3 68 4c23 1 31 9 28 19-3 10-34 14-60 13C14 35 2 29 5 20c2-7 15-12 27-13' stroke={color} />
    </svg>
  );
}

/** Quick red-pen strike over a wrong answer. */
export function PenStrike() {
  const ref = useScreenLength();
  return (
    <svg className='pen-mark pen-strike' viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden='true'>
      <path ref={ref} d='M3 24C25 19 55 25 97 15' stroke='var(--red)' />
    </svg>
  );
}
