'use client';

import { useSyncExternalStore } from 'react';
import { COR_KEY, CORES, type Cor } from '../cor';

const EVENT = 'qm:cor';

export const getCor = (): Cor => (document.documentElement.dataset.cor as Cor) ?? 'amarelo';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function setCor(cor: Cor) {
  document.documentElement.dataset.cor = cor;
  const theme = getComputedStyle(document.documentElement).getPropertyValue('--cor').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme);
  try {
    localStorage.setItem(COR_KEY, cor);
  } catch {
    // Storage blocked: the colour just lasts for this page.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Changes the colour by turning the new cover over the page. */
export function trocarCor(cor: Cor) {
  if (cor === getCor()) return;
  const root = document.documentElement;
  if (!document.startViewTransition || reducedMotion()) return setCor(cor);
  root.dataset.trocando = '';
  const t = document.startViewTransition(() => setCor(cor));
  // A second click skips the first turn; both promises settle either way.
  t.ready.catch(() => undefined);
  void t.finished.finally(() => delete root.dataset.trocando);
}

/** The booklet dealt for a new session: any colour but the current one. */
export function sortearCor(): Cor {
  const outras = CORES.filter(c => c !== getCor());
  return outras[Math.floor(Math.random() * outras.length)];
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

export const useCor = (): Cor => useSyncExternalStore(subscribe, getCor, () => 'amarelo');
