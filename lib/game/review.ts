import type { Area } from '../questions/types';
import { shiftDay } from './ranking';

/**
 * The notebook of mistakes: a question answered wrong comes back the next day,
 * and leaves after three right answers, each further apart. Same rules in the
 * browser (visitors) and on the server (accounts).
 */

/** Days until a question returns, by how many times it was already answered right. */
const GAPS = [1, 3, 7];
export const MAX_SLIPS = 300;

/** Why it went wrong, picked from a list. Only its owner sees it. */
export const REASONS = ['Li rápido demais', 'Não sabia a matéria', 'Errei a conta', 'Fiquei entre duas'] as const;

export interface Slip {
  area: Area;
  topic?: string;
  /** First day it should come back. */
  due: string;
  /** Right answers since the mistake. */
  step: number;
  /** Index in REASONS. */
  why?: number;
}
export type Slips = Record<string, Slip>;

export interface Marked {
  id: string;
  area: Area;
  topic?: string;
  right: boolean;
  /** Left empty: not a mistake to learn from. */
  blank?: boolean;
  /** The person had already seen its key this week. */
  known?: boolean;
}

/** Questions that can be found again by id. The Open Trivia DB and user quizzes cannot. */
export const SLIP_ID = /^(enem-\d{4}-\d{1,3}(-ingles)?|local-\d{1,3})$/;

export function review(slips: Slips, marked: readonly Marked[], today: string): { slips: Slips; mended: number } {
  const next = { ...slips };
  let mended = 0;
  for (const m of marked) {
    if (m.blank || !SLIP_ID.test(m.id)) continue;
    const old = Object.hasOwn(next, m.id) ? next[m.id] : undefined;
    if (!m.right) next[m.id] = { area: m.area, ...(m.topic ? { topic: m.topic } : {}), due: shiftDay(today, GAPS[0]), step: 0, ...(old?.why === undefined ? {} : { why: old.why }) };
    // Answering again on the same day is practice; it does not count as remembering.
    else if (old && old.due <= today) {
      mended++;
      const step = old.step + 1;
      if (step >= GAPS.length) delete next[m.id];
      else next[m.id] = { ...old, step, due: shiftDay(today, GAPS[step]) };
    }
  }
  const all = Object.entries(next);
  return { slips: all.length <= MAX_SLIPS ? next : Object.fromEntries(all.sort(([, a], [, b]) => b.due.localeCompare(a.due)).slice(0, MAX_SLIPS)), mended };
}

/** Ids ready to come back, the longest waiting first. */
export const dueNow = (slips: Slips, today: string) =>
  Object.entries(slips)
    .filter(([, s]) => s.due <= today)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due))
    .map(([id]) => id);

/** Two notebooks become one: the furthest behind wins, so nothing is skipped. */
export function mergeSlips(a: Slips, b: Slips): Slips {
  const out = { ...a };
  for (const [id, s] of Object.entries(b)) if (!Object.hasOwn(out, id) || s.step < out[id].step) out[id] = s;
  return out;
}
