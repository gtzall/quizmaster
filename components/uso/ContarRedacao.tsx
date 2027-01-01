'use client';

import { useEffect } from 'react';
import { contarRedacao } from '@/lib/client/uso';

/** On the sheet of an essay: counts it when it was made just now. Reads only the time it was made, never the text. */
export function ContarRedacao() {
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) return;
    try {
      const c = JSON.parse(localStorage.getItem(`qm.redacao.${id}`) ?? 'null') as { redacao?: { criada?: number } } | null;
      if (Date.now() - (c?.redacao?.criada ?? 0) < 60_000) contarRedacao(id);
    } catch {
      // Not readable here: not counted.
    }
  }, []);
  return null;
}
