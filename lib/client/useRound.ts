'use client';

import { useCallback, useRef, useState } from 'react';
import type { BadgeId } from '../game/badges';
import type { BotMove } from '../game/bot';
import type { Comparison } from '../server/challenges';
import type { OwnView } from '../server/players';
import { api } from './api';
import { getLook } from './look';
import { saveRound, type SavedRound } from './saved';

/** What /api/rodadas/entregar says about a finished round. */
export interface Outcome {
  correct: number;
  total: number;
  proof: string | null;
  keys?: { correct: number; explanation: string | null }[];
  score?: { gained: number; before: number; badges: BadgeId[]; counted: boolean; repeated: number; free: boolean; me: OwnView } | null;
  challenge?: { code: string; pass: string; full: boolean; me: string; comparison: Comparison } | null;
}

export interface Checked {
  choice: number | null;
  correct: number;
  explanation: string | null;
  receipt: string;
  robot?: BotMove;
}

/**
 * A round in play. With a ticket the server holds the answer key and corrects
 * each answer; without one (a user's own quiz) the key is already here. Every
 * change is saved before anything else happens.
 */
export function useRound(initial: SavedRound) {
  const [round, setRound] = useState(initial);
  const now = useRef(initial);

  const change = useCallback((next: (r: SavedRound) => SavedRound) => {
    now.current = next(now.current);
    saveRound(now.current);
    setRound(now.current);
  }, []);

  const check = useCallback(
    async (index: number, choice: number | null, timeMs = 0): Promise<Checked> => {
      const { ticket, questions } = now.current;
      const res: Checked = ticket
        ? await api<Checked>('/api/rodadas/conferir', { body: { ticket, index, choice, timeMs: Math.round(timeMs) } })
        : { choice, correct: questions[index].correct, explanation: questions[index].explanation, receipt: '' };
      const at = <T,>(list: T[], v: T) => list.map((x, i) => (i === index ? v : x));
      change(r => ({
        ...r,
        questions: at(r.questions, { ...r.questions[index], correct: res.correct, explanation: res.explanation }),
        answers: at(r.answers, res.choice),
        revealed: at(r.revealed, true),
        receipts: res.receipt ? [...r.receipts, res.receipt] : r.receipts,
        duel: res.robot ? [...(r.duel ?? []), { timeMs, bot: res.robot }] : r.duel,
      }));
      return res;
    },
    [change]
  );

  /** Hands the round in. An exam sends its answers and gets its key back. */
  const hand = useCallback(async (): Promise<Outcome | null> => {
    const { ticket, receipts, answers, mode } = now.current;
    if (!ticket) return null;
    const out = await api<Outcome>('/api/rodadas/entregar', { body: { ticket, receipts, answers: mode === 'prova' ? answers : undefined, look: getLook() } });
    const keys = out.keys;
    if (keys) change(r => ({ ...r, questions: r.questions.map((q, i) => ({ ...q, ...keys[i] })), revealed: r.revealed.map(() => true) }));
    return out;
  }, [change]);

  return { round, change, check, hand };
}
