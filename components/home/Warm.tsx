'use client';

import { useEffect } from 'react';

/**
 * What is under the first screen starts undrawn (content-visibility). Once the page is quiet it is drawn
 * a piece at a time, so the scroll finds it ready and never pays for a whole row at once.
 */
export function Warm() {
  useEffect(() => {
    const left = [...document.querySelectorAll<HTMLElement>('[data-warm]')];
    let id = 0;
    // Safari has no idle callback.
    const idle = typeof requestIdleCallback === 'function';
    const later = (f: () => void) => (idle ? requestIdleCallback(f, { timeout: 1500 }) : Number(setTimeout(f, 120)));
    const one = () => {
      const el = left.shift();
      if (!el) return;
      el.style.contentVisibility = 'visible';
      id = later(one);
    };
    id = later(one);
    return () => (idle ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  return null;
}
