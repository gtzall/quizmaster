'use client';

import { useRouter } from 'next/navigation';
import { useSyncExternalStore } from 'react';

/** Where a tap is taking the person while the page is still coming. The tapped link, the tabs and the line on top answer to it at once. */
let to: string | null = null;
let from: Element | null = null;
let work = 0;
let touched = -Infinity;
const listeners = new Set<() => void>();

const show = () => {
  document.documentElement.toggleAttribute('data-going', !!to || work > 0);
  listeners.forEach(f => f());
};
export function going(path: string | null, link: Element | null = null) {
  from?.removeAttribute('data-going');
  to = path;
  from = link;
  from?.setAttribute('data-going', '');
  show();
}
export const useGoing = () =>
  useSyncExternalStore(
    f => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => to,
    () => null
  );

/** For the buttons that go somewhere by code. */
export function useGo() {
  const router = useRouter();
  return (href: string) => {
    const path = href.split('?')[0];
    if (path !== window.location.pathname) going(path);
    router.push(href);
  };
}

export const touch = () => (touched = performance.now());
/** A request that came from a tap shows on the same line. What the site does by itself does not. */
export function working(): () => void {
  if (performance.now() - touched > 400) return () => undefined;
  work++;
  show();
  return () => {
    work--;
    show();
  };
}
