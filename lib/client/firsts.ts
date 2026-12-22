'use client';

import { readLocalHistory } from './account';

const KEY = 'qm.primeiras';
const PARTS = 4;

/** Which of the explained rounds comes next for a newcomer, or null for someone who already studied here. */
export function nextFirst(): number | null {
  try {
    const saved = localStorage.getItem(KEY);
    const n = saved === null ? (readLocalHistory().length ? PARTS : 0) : Number(saved);
    if (!(n < PARTS)) return null;
    return n;
  } catch {
    return null;
  }
}
/** Called once the round is really on the screen, so a failed request does not use it up. */
export function tookFirst(n: number) {
  try {
    localStorage.setItem(KEY, String(n + 1));
  } catch {
    // Storage blocked: the same ten come again.
  }
}
