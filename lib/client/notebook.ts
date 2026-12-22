'use client';

import { dayOf, shiftDay } from '../game/ranking';
import { mergeSlips, REASONS, review, SLIP_ID, type Marked, type Slips } from '../game/review';
import type { Question } from '../questions/types';
import { api } from './api';

/** The notebook of mistakes of a visitor. An account keeps its own on the server, by the same rules. */
const KEY = 'qm.revisao.v1';

export function readSlips(): Slips {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    return raw && typeof raw === 'object' ? (raw as Slips) : {};
  } catch {
    return {};
  }
}
const write = (s: Slips) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage blocked: nothing comes back tomorrow, the round itself is fine.
  }
};

export const noteRound = (marked: Marked[]) => write(review(readSlips(), marked, dayOf(Date.now())).slips);

export const canKeep = (q: Question) => SLIP_ID.test(q.id);

/** Puts one question in the notebook now, to come back tomorrow. */
export async function keep(q: Question, account: boolean, why?: number): Promise<void> {
  const slip = { area: q.area, ...(q.topic ? { topic: q.topic } : {}), due: shiftDay(dayOf(Date.now()), 1), step: 0, ...(why === undefined ? {} : { why }) };
  if (!account) return write(mergeSlips({ ...readSlips(), ...(why === undefined ? {} : { [q.id]: slip }) }, { [q.id]: slip }));
  await api('/api/revisao', { body: { slips: { [q.id]: slip } } });
  if (why !== undefined && why < REASONS.length) await api('/api/revisao', { body: { id: q.id, why } });
}

/** After signing in: what was kept here goes to the account. */
export async function handOver(): Promise<void> {
  const slips = readSlips();
  if (!Object.keys(slips).length) return;
  await api('/api/revisao', { body: { slips } });
  write({});
}
