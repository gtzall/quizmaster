'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from '@/lib/client/account';
import { scoreExam } from '@/lib/game/scoring';
import type { Question } from '@/lib/questions/types';
import type { Mode } from '@/lib/validation';
import { QuestionView } from './QuestionView';
import { ResultSheet } from './ResultSheet';
import s from './runner.module.css';

interface Props {
  questions: Question[];
  mode: Extract<Mode, 'treino' | 'estudo' | 'quiz'>;
  label: string;
  notice?: string | null;
  /** Study mode: free navigation and a "show answer" button. */
  study?: boolean;
  onExit: () => void;
  onAgain?: () => void;
}

export function PracticeRunner({ questions, mode, label, notice, study = false, onExit, onAgain }: Props) {
  const { record, user } = useAccount();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [revealed, setRevealed] = useState<boolean[]>(() => questions.map(() => false));
  const [done, setDone] = useState(false);
  const started = useRef(0);
  const [duration, setDuration] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    started.current = Date.now();
  }, []);

  const q = questions[index];
  const last = index === questions.length - 1;

  const choose = useCallback(
    (choice: number) => {
      setAnswers(a => a.map((v, i) => (i === index ? choice : v)));
      setRevealed(r => r.map((v, i) => (i === index ? true : v)));
    },
    [index]
  );

  const finish = useCallback(() => {
    const ms = Date.now() - started.current;
    setDuration(ms);
    setDone(true);
    const r = scoreExam(questions, answers);
    const answered = study ? answers.filter(a => a !== null).length : r.total;
    if (answered > 0) {
      void record({ mode, label, total: answered, correct: r.correct, durationMs: ms, byArea: r.byArea });
    }
  }, [answers, label, mode, questions, record, study]);

  const go = useCallback(
    (to: number) => {
      setIndex(to);
      sheetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sheetRef.current?.focus({ preventScroll: true });
    },
    []
  );

  const next = useCallback(() => (last ? finish() : go(index + 1)), [finish, go, index, last]);

  useEffect(() => {
    if (done || !revealed[index]) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, index, next, revealed]);

  if (done) {
    const r = scoreExam(questions, answers);
    const answered = answers.filter(a => a !== null).length;
    return (
      <ResultSheet
        title={r.correct === r.total ? 'Gabaritou.' : r.correct >= r.total * 0.7 ? 'Mandou bem.' : 'Bora revisar.'}
        correct={r.correct}
        total={study ? answered || r.total : r.total}
        durationMs={duration}
        byArea={r.byArea}
        saved={answered > 0 ? (user ? 'account' : 'local') : null}
        actions={
          <>
            {onAgain && <button className='btn btn-pen' onClick={onAgain}>Mais 10 questões</button>}
            <button className='btn btn-ghost' onClick={onExit}>Mudar a escolha</button>
          </>
        }
      >
        <ol className={s.review} aria-label='Resumo por questão'>
          {questions.map((item, i) => {
            const a = answers[i];
            const state = a === null ? s.blank : a === item.correct ? s.ok : s.bad;
            return (
              <li key={item.id} className={state}>
                Questão {i + 1}: {a === null ? 'em branco' : a === item.correct ? 'certa' : `marcou ${item.alternatives[a].letter}, era ${item.alternatives[item.correct].letter}`}
              </li>
            );
          })}
        </ol>
      </ResultSheet>
    );
  }

  return (
    <div>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.bar}>
        <span>{label}</span>
        <div className={s.progress} role='progressbar' aria-label='Progresso' aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1}>
          <span style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>
      </div>
      <div className='sheet' ref={sheetRef} tabIndex={-1} style={{ scrollMarginTop: 90 }}>
        <QuestionView
          key={q.id}
          question={q}
          index={index}
          total={questions.length}
          selected={answers[index]}
          reveal={revealed[index]}
          onSelect={choose}
        />
        <div className={s.nav}>
          <div>
            {study && index > 0 && (
              <button className='btn btn-ghost' onClick={() => go(index - 1)}>
                Anterior
              </button>
            )}
            {study && !revealed[index] && (
              <button className='btn btn-ghost' onClick={() => setRevealed(r => r.map((v, i) => (i === index ? true : v)))}>
                Ver resposta
              </button>
            )}
          </div>
          <div>
            {(revealed[index] || study) && (
              <button className='btn btn-pen' onClick={next}>
                {last ? 'Ver resultado' : study && !revealed[index] ? 'Pular' : 'Próxima'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
