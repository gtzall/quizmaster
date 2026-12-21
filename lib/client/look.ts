'use client';

import { useSyncExternalStore } from 'react';
import { CAST_IDS, type CastId } from '@/components/caststub/types';

const KEY = 'qm.personagem';
const EVENT = 'qm:personagem';
let current: CastId | null = null;

function read(): CastId {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY) as CastId;
    current = CAST_IDS.includes(saved) ? saved : 'borracha';
  } catch {
    current = 'borracha';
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
export const useLook = () => useSyncExternalStore(subscribe, read, () => 'borracha' as CastId);
export const getLook = read;
