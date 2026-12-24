'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

const listen = (f: () => void) => {
  window.addEventListener('online', f);
  window.addEventListener('offline', f);
  return () => {
    window.removeEventListener('online', f);
    window.removeEventListener('offline', f);
  };
};
export const useOnline = () => useSyncExternalStore(listen, () => navigator.onLine, () => true);

/**
 * Put beside a message of failure: does it again by itself when the connection is back. The browser only
 * knows about the cable, so while this is on the screen it also asks the server now and then.
 */
export function AoVoltar({ faz, caiu = false }: { faz: () => void; /** The connection is known to be down. */ caiu?: boolean }) {
  const run = useRef(faz);
  useEffect(() => {
    run.current = faz;
  });
  useEffect(() => {
    let was = !caiu && navigator.onLine;
    const ask = () => {
      if (document.hidden) return;
      fetch('/icon.svg', { method: 'HEAD', cache: 'no-store' }).then(
        r => {
          if (r.ok && !was) run.current();
          was = r.ok;
        },
        () => (was = false)
      );
    };
    // The network is back; whether the site answers is asked before trying again.
    const back = () => {
      was = false;
      ask();
    };
    window.addEventListener('online', back);
    if (was) ask();
    const t = setInterval(ask, 8000);
    return () => {
      window.removeEventListener('online', back);
      clearInterval(t);
    };
  }, [caiu]);
  return null;
}
