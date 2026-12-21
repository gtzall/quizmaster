'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Difficulty } from '../game/bot';
import type { Question } from '../questions/types';

type Mode = 'prova' | 'treino' | 'estudo' | 'duelo';

export type QuestionQuery =
  | { source: 'enem'; mode: Mode; year: number | 'any'; area: string; count: number }
  | { source: 'duelo'; mode: 'duelo'; robo: Difficulty; area: string; count: number }
  | { source: 'opentdb'; mode: Mode; robo?: Difficulty; count: number }
  | { source: 'desafio'; code: string };

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; questions: Question[]; ticket: string; robotMs?: number[]; notice: string | null };

export const toSearch = (q: QuestionQuery): string =>
  new URLSearchParams(Object.entries(q).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]]))).toString();

/** Loads a question set from /api/questions when `query` is set. */
export function useQuestions(query: QuestionQuery | null) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const [nonce, setNonce] = useState(0);
  const key = query ? toSearch(query) : null;

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading state for a fetch started here
    setState({ status: 'loading' });
    fetch(`/api/questions?${key}`, { signal: ctrl.signal })
      .then(async r => {
        const data = (await r.json()) as { questions?: Question[]; ticket?: string; robotMs?: number[]; notice?: string | null; error?: string };
        if (!r.ok || !data.questions || !data.ticket) throw new Error(data.error ?? 'Falha ao carregar');
        if (data.questions.length === 0) throw new Error('Nenhuma questão encontrada para essa escolha.');
        setState({ status: 'ready', questions: data.questions, ticket: data.ticket, robotMs: data.robotMs, notice: data.notice ?? null });
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setState({ status: 'error', message: e instanceof Error ? e.message : 'Falha ao carregar' });
      });
    return () => ctrl.abort();
  }, [key, nonce]);

  const retry = useCallback(() => setNonce(n => n + 1), []);
  return { state, retry };
}
