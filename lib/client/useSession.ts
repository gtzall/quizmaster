'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Difficulty } from '../game/bot';
import type { Nivel } from '../questions/nivel';
import type { Question } from '../questions/types';
import { api, messageOf } from './api';
import { dropRound, forgetHere, readHere, readWaiting, saveRound, tidyRounds, type SavedRound } from './saved';

export type QuestionQuery =
  | { source: 'enem'; mode: 'prova' | 'treino' | 'estudo'; year: number | 'any'; area: string; count: number }
  | { source: 'duelo'; mode: 'duelo'; robo: Difficulty; area: string; count: number }
  | { source: 'opentdb'; mode: 'treino' | 'duelo'; robo?: Difficulty; count: number }
  | { source: 'primeiras'; mode: 'treino'; parte: number; count: number }
  | { source: 'assunto'; mode: 'treino'; topic: string; count: number }
  | { source: 'revisao' | 'favoritas'; mode: 'treino'; ids?: string; count: number }
  | { source: 'nivel'; mode: 'treino'; nivel: Nivel; area: string; topic?: string; year: number | 'any'; count: number }
  | { source: 'desafio'; code: string };

const search = (q: QuestionQuery) => new URLSearchParams(Object.entries(q).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]]))).toString();

interface Served {
  questions: Question[];
  ticket: string;
  robotMs?: number[];
  notice: string | null;
}

export type Session =
  | { status: 'setup' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  /** `run` changes with every new set, so the runner starts clean. */
  | { status: 'playing'; run: number; round: SavedRound };

/**
 * Setup, loading, playing. A round this tab was in opens again by itself; one
 * left in another visit is offered through `waiting`.
 */
export function useSession(slot: string, resume = true) {
  const [session, setSession] = useState<Session>({ status: 'setup' });
  const [waiting, setWaiting] = useState<SavedRound | null>(null);
  const last = useRef<(() => void) | null>(null);
  const runs = useRef(0);
  const asked = useRef<AbortController | null>(null);
  /** The address already said what to do, so nothing resumes by itself. */
  const told = useRef(false);

  const play = useCallback((round: SavedRound) => {
    asked.current?.abort();
    tidyRounds();
    saveRound(round);
    setWaiting(null);
    setSession({ status: 'playing', run: ++runs.current, round });
  }, []);

  useEffect(() => {
    if (!resume || told.current) return;
    const here = readHere(slot);
    if (here) setSession({ status: 'playing', run: ++runs.current, round: here });
    else setWaiting(readWaiting().find(r => r.slot === slot) ?? null);
  }, [resume, slot]);

  useEffect(() => () => asked.current?.abort(), []);

  const open = useCallback(
    (query: QuestionQuery, mode: SavedRound['mode'], label: string, onOpen?: () => void) => {
      told.current = true;
      const go = async () => {
        asked.current?.abort();
        const ctrl = (asked.current = new AbortController());
        setSession({ status: 'loading' });
        try {
          const got = await api<Served>(`/api/questions?${search(query)}`);
          if (ctrl.signal.aborted) return;
          if (!got.questions.length) throw new Error('Nenhuma questão encontrada para essa escolha.');
          play({
            slot,
            mode,
            label,
            at: Date.now(),
            notice: got.notice,
            ticket: got.ticket,
            robotMs: got.robotMs,
            questions: got.questions,
            answers: got.questions.map(() => null),
            revealed: got.questions.map(() => false),
            receipts: [],
            index: 0,
            done: false,
          });
          onOpen?.();
        } catch (e) {
          if (!ctrl.signal.aborted) setSession({ status: 'error', message: messageOf(e) });
        }
      };
      last.current = () => void go();
      void go();
    },
    [play, slot]
  );

  /** Before starting from the address: a round left halfway is offered instead of thrown away. False when there is none. */
  const hold = useCallback(() => {
    const here = readHere(slot);
    const half = here && !here.done && here.answers.some(a => a !== null) ? here : readWaiting().find(r => r.slot === slot);
    if (!half) return false;
    told.current = true;
    setWaiting(half);
    setSession({ status: 'setup' });
    return true;
  }, [slot]);

  const retry = useCallback(() => last.current?.(), []);
  /** Back to the choices. The round is thrown away only when it is over, or when nothing was answered. */
  const leave = useCallback(
    (drop: boolean) => {
      asked.current?.abort();
      const here = readHere(slot);
      if (here && (drop || !here.answers.some(a => a !== null))) dropRound(slot, here.at);
      forgetHere(slot);
      setWaiting(readWaiting().find(r => r.slot === slot) ?? null);
      setSession({ status: 'setup' });
    },
    [slot]
  );

  return { session, waiting, open, play, hold, retry, leave };
}
