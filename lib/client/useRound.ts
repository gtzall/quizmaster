'use client';

import { useCallback, useRef, useState } from 'react';
import type { BadgeId } from '../game/badges';
import type { BotMove } from '../game/bot';
import type { Question } from '../questions/types';
import type { Comparison } from '../server/challenges';
import type { OwnView } from '../server/players';
import { api } from './api';
import { getLook } from './look';

/** What /api/rodadas/entregar says about a finished round. */
export interface Outcome {
  correct: number;
  total: number;
  proof: string | null;
  keys?: { correct: number; explanation: string | null }[];
  score?: { gained: number; before: number; badges: BadgeId[]; counted: boolean; me: OwnView } | null;
  challenge?: { code: string; pass: string; full: boolean; me: string; comparison: Comparison } | null;
}

interface Checked {
  choice: number | null;
  correct: number;
  explanation: string | null;
  receipt: string;
  robot?: BotMove;
}

/**
 * A round in play. With a ticket the server holds the answer key and corrects
 * each answer; without one (a user's own quiz) the key is already here.
 */
export function useRound(served: Question[], ticket: string | null) {
  const [questions, setQuestions] = useState(served);
  const receipts = useRef<string[]>([]);

  const learn = useCallback((keys: (Pick<Checked, 'correct' | 'explanation'> | null)[]) => setQuestions(qs => qs.map((q, i) => (keys[i] ? { ...q, correct: keys[i].correct, explanation: keys[i].explanation } : q))), []);

  const check = useCallback(
    async (index: number, choice: number | null, timeMs = 0): Promise<Checked> => {
      if (!ticket) return { choice, correct: served[index].correct, explanation: served[index].explanation, receipt: '' };
      const res = await api<Checked>('/api/rodadas/conferir', { body: { ticket, index, choice, timeMs: Math.round(timeMs) } });
      receipts.current.push(res.receipt);
      learn(served.map((_, i) => (i === index ? res : null)));
      return res;
    },
    [learn, served, ticket]
  );

  /** Hands the round in. `answers` only matters for an exam. */
  const hand = useCallback(
    async (answers?: (number | null)[]): Promise<Outcome | null> => {
      if (!ticket) return null;
      const out = await api<Outcome>('/api/rodadas/entregar', { body: { ticket, receipts: receipts.current, answers, look: getLook() } });
      if (out.keys) learn(out.keys);
      return out;
    },
    [learn, ticket]
  );

  return { questions, check, hand };
}
