'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_LOOK, isCast, type CastId } from '@/components/cast/types';

const KEY = 'qm.personagem';
const EVENT = 'qm:personagem';
let current: CastId | null = null;

function read(): CastId {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    current = isCast(saved) ? saved : DEFAULT_LOOK;
  } catch {
    current = DEFAULT_LOOK;
  }
  return current;
}

/** The character that stands for you here. Kept in this browser; an account also keeps it on the server. */
export function setLook(look: CastId) {
  current = look;
  try {
    localStorage.setItem(KEY, look);
  } catch {
    // Storage blocked: it lasts for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
export const useLook = () => useSyncExternalStore(subscribe, read, () => DEFAULT_LOOK);
export const getLook = read;
