'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from '@/lib/client/account';
import { examDurationSeconds, formatClock, scoreExam } from '@/lib/game/scoring';
import type { Question } from '@/lib/questions/types';
import { QuestionView } from './QuestionView';
import { ResultSheet } from './ResultSheet';
import s from './exam.module.css';

interface Props {
  questions: Question[];
  label: string;
  notice?: string | null;
  onExit: () => void;
}

export function ExamRunner({ questions, label, notice, onExit }: Props) {
  const { record, user } = useAccount();
  const total = examDurationSeconds(questions);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [left, setLeft] = useState(total);
  const [confirming, setConfirming] = useState(false);
  const [finished, setFinished] = useState<{ ms: number; timeout: boolean } | null>(null);
  const startedAt = useRef(0);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const topRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(
    (timeout: boolean) => {
      const ms = Math.min(Date.now() - startedAt.current, total * 1000);
      const r = scoreExam(questions, answersRef.current);
      setFinished({ ms, timeout });
      void record({ mode: 'prova', label, total: r.total, correct: r.correct, durationMs: ms, byArea: r.byArea });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [label, questions, record, total]
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });
    startedAt.current = Date.now();
    const id = window.setInterval(() => {
      const remaining = total - Math.floor((Date.now() - startedAt.current) / 1000);
      setLeft(Math.max(0, remaining));
    }, 1000);
    return () => window.clearInterval(id);
  }, [total]);

  useEffect(() => {
    if (left === 0 && !finished) finish(true);
  }, [left, finished, finish]);

  const go = useCallback((to: number) => {
    setIndex(to);
    setConfirming(false);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    if (finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && index < questions.length - 1) go(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, go, index, questions.length]);

  const choose = useCallback((c: number) => setAnswers(a => a.map((v, i) => (i === index ? c : v))), [index]);

  if (finished) {
    const r = scoreExam(questions, answers);
    return (
      <ResultSheet
        title={finished.timeout ? 'O tempo acabou.' : 'Prova entregue.'}
        correct={r.correct}
        total={r.total}
        durationMs={finished.ms}
        byArea={r.byArea}
        saved={user ? 'account' : 'local'}
        actions={
          <button className='btn btn-pen' onClick={onExit}>
            Fazer outra prova
          </button>
        }
      >
        <div className={s.review}>
          <h3 style={{ fontSize: 26, marginTop: 10 }}>Correção questão por questão</h3>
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

  const blank = answers.filter(a => a === null).length;
  const q = questions[index];

  return (
    <div ref={topRef} style={{ scrollMarginTop: 90 }}>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.layout}>
        <div className='sheet'>
          <QuestionView key={q.id} question={q} index={index} total={questions.length} selected={answers[index]} reveal={false} onSelect={choose} />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 26 }}>
            <button className='btn btn-ghost' disabled={index === 0} onClick={() => go(index - 1)}>
              Anterior
            </button>
            {index < questions.length - 1 ? (
              <button className='btn btn-pen' onClick={() => go(index + 1)}>
                Próxima
              </button>
            ) : (
              <button className='btn btn-pen' onClick={() => setConfirming(true)}>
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
              <div style={{ display: 'flex', gap: 8 }}>
                <button className='btn btn-small' onClick={() => finish(false)} autoFocus>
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
