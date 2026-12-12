'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Question } from '../questions/types';

export type QuestionQuery =
  | { source: 'enem'; year: number | 'any'; area: string; count: number }
  | { source: 'duelo'; area: string; count: number }
  | { source: 'opentdb' | 'local'; count: number };

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; questions: Question[]; notice: string | null };

export function toSearch(q: QuestionQuery): string {
  const p = new URLSearchParams({ source: q.source, count: String(q.count) });
  if (q.source === 'enem') p.set('year', String(q.year));
  if ('area' in q) p.set('area', q.area);
  return p.toString();
}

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
        const data = (await r.json()) as { questions?: Question[]; notice?: string | null; error?: string };
        if (!r.ok || !data.questions) throw new Error(data.error ?? 'Falha ao carregar');
        if (data.questions.length === 0) throw new Error('Nenhuma questão encontrada para essa escolha.');
        setState({ status: 'ready', questions: data.questions, notice: data.notice ?? null });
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
