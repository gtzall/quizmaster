'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { BadgeId } from '../game/badges';
import type { BotMove } from '../game/bot';
import type { Comparison } from '../server/challenges';
import type { OwnView } from '../server/players';
import { api } from './api';
import { getLook } from './look';
import { follow, isShared, keepHere, saveRound, type SavedRound } from './saved';

/** What /api/rodadas/entregar says about a finished round. */
export interface Outcome {
  correct: number;
  total: number;
  proof: string | null;
  keys?: { correct: number; explanation: string | null; review?: boolean }[];
  /** Exam: the answer card that counted, the first one handed in. */
  answers?: (number | null)[];
  score?: { gained: number; before: number; badges: BadgeId[]; counted: boolean; repeated: number; free: boolean; me: OwnView } | null;
  challenge?: { code: string; pass: string; full: boolean; me: string; comparison: Comparison } | null;
}

export interface Checked {
  choice: number | null;
  correct: number;
  explanation: string | null;
  review?: boolean;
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

  // Two tabs on the same round show the same answers.
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage || !isShared(e.key, now.current)) return;
      const next = follow(now.current, e.newValue);
      if (!next) return;
      now.current = next;
      keepHere(next);
      setRound(next);
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const check = useCallback(
    async (index: number, choice: number | null, timeMs = 0): Promise<Checked> => {
      const { ticket, questions } = now.current;
      const res: Checked = ticket
        ? await api<Checked>('/api/rodadas/conferir', { body: { ticket, index, choice, timeMs: Math.round(timeMs) } })
        : { choice, correct: questions[index].correct, explanation: questions[index].explanation, receipt: '' };
      const at = <T,>(list: T[], v: T) => list.map((x, i) => (i === index ? v : x));
      // Another tab may have brought this answer while ours was on its way.
      if (now.current.revealed[index]) return res;
      change(r => ({
        ...r,
        questions: at(r.questions, { ...r.questions[index], correct: res.correct, explanation: res.explanation, review: res.review }),
        answers: at(r.answers, res.choice),
        revealed: at(r.revealed, true),
        receipts: res.receipt ? [...r.receipts, res.receipt] : r.receipts,
        duel: res.robot ? [...(r.duel ?? []), { timeMs, bot: res.robot }] : r.duel,
      }));
      return res;
    },
    [change]
  );

  /** Hands the round in. An exam sends its answers and gets its key back, which shows after `before`. */
  const hand = useCallback(async (before?: Promise<void>): Promise<Outcome | null> => {
    const { ticket, receipts, answers, mode } = now.current;
    if (!ticket) return null;
    const out = await api<Outcome>('/api/rodadas/entregar', { body: { ticket, receipts, answers: mode === 'prova' ? answers : undefined, look: getLook() } });
    const { keys } = out;
    await before;
    if (keys)
      change(r => {
        const counted = out.answers ?? r.answers;
        return { ...r, questions: r.questions.map((q, i) => ({ ...q, ...keys[i] })), answers: counted, revealed: r.revealed.map(() => true), elsewhere: r.elsewhere || counted.some((a, i) => a !== r.answers[i]) };
      });
    return out;
  }, [change]);

  return { round, change, check, hand };
}
