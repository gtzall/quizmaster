'use client';

import { useSyncExternalStore } from 'react';
import { CAST_IDS, DEFAULT_LOOK, isCast, type CastId } from '@/components/cast/types';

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

/** Someone who never chose and meets their own double becomes somebody else, so two players never look the same by accident. */
export function avoidLook(taken: string) {
  try {
    if (localStorage.getItem(KEY) || read() !== taken) return;
  } catch {
    return;
  }
  const free = CAST_IDS.filter(id => id !== taken);
  setLook(free[Math.floor(Math.random() * free.length)]);
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
export const useLook = () => useSyncExternalStore(subscribe, read, () => DEFAULT_LOOK);
export const getLook = read;
