'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { going, touch } from '@/lib/client/going';
import { useOnline } from '@/lib/client/online';
import s from './shell.module.css';

/** Opened by themselves once the site is quiet, so they are there without internet. */
const ALWAYS = ['/', '/estudar', '/provas', '/favoritos', '/revisao', '/treino'];

/** Answers every tap at once, keeps the pages for when there is no internet, and says when there is none. */
export function Pulse() {
  const path = usePathname();
  const online = useOnline();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      touch();
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin) return;
      if (a.pathname !== location.pathname) going(a.pathname, a);
    };
    const clear = () => going(null);
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', touch, true);
    // Coming back from the browser's own memory, or a trip that never ended.
    window.addEventListener('pageshow', clear);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', touch, true);
      window.removeEventListener('pageshow', clear);
    };
  }, []);
  useEffect(() => {
    going(null);
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const keep = (keep: string[]) =>
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(r => r.active?.postMessage({ keep }))
        // A browser that does not allow it loses only this.
        .catch(() => undefined);
    // This page and our own words for the others come first, the rest once the visit has settled.
    const soon = setTimeout(() => void keep([path]), 1500);
    const later = setTimeout(() => void keep(saver ? [] : ALWAYS), 5000);
    return () => {
      clearTimeout(soon);
      clearTimeout(later);
    };
  }, [path]);
  return (
    <>
      <span className={s.going} aria-hidden='true' />
      <p className={s.offline} role='status'>
        {!online && 'Sem internet. Só abre o que já está guardado aqui.'}
      </p>
    </>
  );
}
