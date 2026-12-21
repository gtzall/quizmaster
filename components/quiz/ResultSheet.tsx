'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import type { Outcome } from '@/lib/client/useRound';
import { reducedMotion } from '@/lib/client/cor';
import { formatClock, percent } from '@/lib/game/scoring';
import { AREA_LABEL, type Area, type Question } from '@/lib/questions/types';
import { GradedCard } from './GradedCard';
import { PenCircle } from './PenMarks';
import { Rolling } from './Rolling';
import { RoundAfter } from './RoundAfter';
import s from './result.module.css';

interface Props {
  /** What the teacher writes next to the grade. */
  title: string;
  questions: Question[];
  answers: (number | null)[];
  /** Questions that count for the grade. Study mode leaves out the blank ones. */
  total: number;
  durationMs?: number;
  byArea?: Partial<Record<Area, { correct: number; total: number }>>;
  saved: 'account' | 'local' | null;
  children?: ReactNode;
  actions: ReactNode;
  /** What the server said about the round. */
  outcome?: Outcome | 'waiting' | 'failed' | null;
  onRetry?: () => void;
  ticket?: string | null;
}

/** Marks one row after another, faster on long exams, never over three seconds. */
function useCorrection(n: number) {
  const [marked, setMarked] = useState(0);
  useEffect(() => {
    if (marked >= n) return;
    const wait = reducedMotion() ? 0 : marked === 0 ? 600 : Math.min(230, 2600 / n);
    const id = window.setTimeout(() => setMarked(m => (reducedMotion() ? n : m + 1)), wait);
    return () => window.clearTimeout(id);
  }, [marked, n]);
  return { marked, finish: () => setMarked(n) };
}

export function ResultSheet({ title, questions, answers, total, durationMs, byArea, saved, children, actions, outcome, onRetry, ticket }: Props) {
  const { marked, finish } = useCorrection(questions.length);
  const isRight = (q: Question, i: number) => answers[i] === q.correct;
  const correct = questions.filter(isRight).length;
  const soFar = questions.slice(0, marked).filter(isRight).length;
  const over = marked >= questions.length;
  const areas = Object.entries(byArea ?? {}) as [Area, { correct: number; total: number }][];

  return (
    <section className={`sheet ${s.sheet}`} data-over={over} aria-labelledby='result-title' onClick={over ? undefined : finish}>
      <div className={s.top}>
        <div className={s.teacher}>
          <p className={s.grade}>
            <Rolling value={soFar} />
            <small aria-hidden='true'>/{total}</small>
            <span className='sr-only'>
              {correct} de {total} certas
            </span>
            {over && <PenCircle />}
          </p>
          <h2 id='result-title' className={s.title}>
            {title}
          </h2>
          <p className={s.meta}>
            {percent(correct, total)}% de acerto{durationMs !== undefined && <> em {formatClock(durationMs / 1000)}</>}.
            {saved === 'account' && ' Guardado no seu histórico.'}
            {saved === 'local' && (
              <>
                {' '}
                Guardado só neste navegador. <Link href='/cadastro'>Crie uma conta</Link> para levar junto.
              </>
            )}
          </p>
          <div className={s.actions}>{actions}</div>
        </div>
        <GradedCard questions={questions} answers={answers} marked={marked} />
      </div>

      {areas.length > 1 && (
        <ul className={s.areas} aria-label='Resultado por área'>
          {areas.map(([area, v]) => (
            <li key={area} className={s.area}>
              <span>{AREA_LABEL[area]}</span>
              <span className={s.bar} aria-hidden='true'>
                <span style={{ transform: `scaleX(${over ? v.correct / v.total : 0})` }} />
              </span>
              <strong>
                {v.correct} de {v.total}
              </strong>
            </li>
          ))}
        </ul>
      )}

      {children}
      <RoundAfter over={over} outcome={outcome ?? null} onRetry={onRetry} ticket={ticket ?? null} />
    </section>
  );
}
