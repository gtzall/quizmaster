'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from '@/lib/client/account';
import { examDurationSeconds, formatClock, scoreExam } from '@/lib/game/scoring';
import { messageOf } from '@/lib/client/api';
import { useRound, type Outcome } from '@/lib/client/useRound';
import type { Question } from '@/lib/questions/types';
import { QuestionView } from './QuestionView';
import { ResultSheet } from './ResultSheet';
import s from './exam.module.css';

interface Props {
  questions: Question[];
  ticket: string;
  label: string;
  notice?: string | null;
  /** The cover is still closed: the clock waits. */
  waiting?: boolean;
  onExit: () => void;
}

export function ExamRunner({ questions: served, ticket, label, notice, waiting = false, onExit }: Props) {
  const { record, user } = useAccount();
  const { questions, hand } = useRound(served, ticket);
  const total = examDurationSeconds(questions);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [left, setLeft] = useState(total);
  const [confirming, setConfirming] = useState(false);
  const [finished, setFinished] = useState<{ ms: number; timeout: boolean; outcome: Outcome } | null>(null);
  /** Handed in and waiting for the correction. `error` keeps the answers and offers another try. */
  const [handing, setHanding] = useState<{ ms: number; timeout: boolean; error?: string } | null>(null);
  const startedAt = useRef(0);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const topRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(
    async (timeout: boolean) => {
      const ms = Math.min(Date.now() - startedAt.current, total * 1000);
      setHanding({ ms, timeout });
      try {
        const outcome = await hand(answersRef.current);
        if (!outcome?.keys) throw new Error('A correção não chegou. Tente de novo.');
        const keys = outcome.keys;
        const r = scoreExam(served.map((q, i) => ({ ...q, correct: keys[i].correct })), answersRef.current);
        setFinished({ ms, timeout, outcome });
        void record({ mode: 'prova', label, total: r.total, correct: r.correct, durationMs: ms, byArea: r.byArea });
        window.scrollTo({ top: 0 });
      } catch (e) {
        setHanding({ ms, timeout, error: messageOf(e) });
      }
    },
    [hand, label, record, served, total]
  );

  useEffect(() => {
    if (waiting) return;
    window.scrollTo({ top: 0 });
    startedAt.current = Date.now();
    const id = window.setInterval(() => {
      const remaining = total - Math.floor((Date.now() - startedAt.current) / 1000);
      setLeft(Math.max(0, remaining));
    }, 1000);
    return () => window.clearInterval(id);
  }, [total, waiting]);

  useEffect(() => {
     
    if (left === 0 && !handing) void finish(true);
  }, [left, handing, finish]);

  const go = useCallback((to: number) => {
    setIndex(to);
    setConfirming(false);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    if (handing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && index < questions.length - 1) go(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handing, go, index, questions.length]);

  const choose = useCallback((c: number) => setAnswers(a => a.map((v, i) => (i === index ? c : v))), [index]);

  if (finished) {
    const r = scoreExam(questions, answers);
    return (
      <ResultSheet
        title={finished.timeout ? 'O tempo acabou.' : 'Prova entregue.'}
        questions={questions}
        answers={answers}
        total={r.total}
        durationMs={finished.ms}
        byArea={r.byArea}
        saved={user ? 'account' : 'local'}
        outcome={finished.outcome}
        ticket={ticket}
        actions={
          <button className='btn' onClick={onExit}>
            Fazer outra prova
          </button>
        }
      >
        <div className={s.review}>
          <h3>Ver cada questão</h3>
          {questions.map((q, i) => {
            const a = answers[i];
            const status = a === null ? 'em branco' : a === q.correct ? 'certa' : 'errada';
            return (
              <details key={q.id}>
                <summary>
                  Questão {i + 1} <span>{status}, {q.sourceLabel}</span>
                </summary>
                <QuestionView question={q} index={i} total={questions.length} selected={a} reveal onSelect={() => undefined} keyboard={false} headingLevel='h3' />
              </details>
            );
          })}
        </div>
      </ResultSheet>
    );
  }

  if (handing) {
    return (
      <div className='sheet' role='status'>
        <h2 className={s.handing}>{handing.error ? 'A prova ainda está com você.' : 'Corrigindo a sua prova.'}</h2>
        {handing.error && (
          <>
            <p>{handing.error} Suas respostas continuam aqui.</p>
            <button className='btn' onClick={() => void finish(handing.timeout)}>
              Entregar de novo
            </button>
          </>
        )}
      </div>
    );
  }

  const blank = answers.filter(a => a === null).length;
  const q = questions[index];

  return (
    <div ref={topRef} style={{ scrollMarginTop: 80 }}>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.layout}>
        <div className='sheet'>
          <QuestionView key={q.id} question={q} index={index} total={questions.length} selected={answers[index]} reveal={false} onSelect={choose} />
          <div className={s.turn}>
            <button className='btn btn-ghost' disabled={index === 0} onClick={() => go(index - 1)}>
              Anterior
            </button>
            {index < questions.length - 1 ? (
              <button className='btn' onClick={() => go(index + 1)}>
                Próxima
              </button>
            ) : (
              <button className='btn' onClick={() => setConfirming(true)}>
                Entregar prova
              </button>
            )}
          </div>
        </div>

        <aside className={s.side} aria-label='Tempo e cartão-resposta'>
          <div className={`${s.clock} ${left < 300 ? s.late : ''}`} role='timer' aria-live='off'>
            <span>Tempo restante</span>
            <strong>{formatClock(left)}</strong>
          </div>
          <div className={s.card}>
            <h2>Cartão-resposta</h2>
            <ol className={s.grid}>
              {questions.map((item, i) => (
                <li key={item.id}>
                  <button
                    className={s.cell}
                    data-marked={answers[i] !== null}
                    aria-current={i === index}
                    aria-label={`Questão ${i + 1}${answers[i] !== null ? `, marcada ${item.alternatives[answers[i]!].letter}` : ', em branco'}`}
                    onClick={() => go(i)}
                  >
                    {answers[i] !== null ? item.alternatives[answers[i]!].letter : i + 1}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          {confirming ? (
            <div className={s.confirm} role='alertdialog' aria-labelledby='confirm-text'>
              <p id='confirm-text'>{blank ? `Ainda tem ${blank} em branco. Entregar mesmo assim?` : 'Tudo marcado. Entregar a prova?'}</p>
              <div>
                <button className='btn btn-small' onClick={() => void finish(false)} autoFocus>
                  Entregar
                </button>
                <button className='btn btn-ghost btn-small' onClick={() => setConfirming(false)}>
                  Voltar
                </button>
              </div>
            </div>
          ) : (
            <button className='btn btn-ghost' onClick={() => setConfirming(true)}>
              Entregar prova
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
