'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '@/lib/client/account';
import { messageOf } from '@/lib/client/api';
import { useRound, type Outcome } from '@/lib/client/useRound';
import { scoreExam } from '@/lib/game/scoring';
import type { Question } from '@/lib/questions/types';
import type { Mode } from '@/lib/validation';
import { Buddy, lookAtOption, Tally } from './Buddy';
import { QuestionView } from './QuestionView';
import { ResultSheet } from './ResultSheet';
import { Rolling } from './Rolling';
import s from './runner.module.css';

interface Props {
  questions: Question[];
  /** Sealed round from the server. Without it the answers are already in `questions`. */
  ticket?: string | null;
  /** A challenge is kept apart from your own history. */
  mode: Extract<Mode, 'treino' | 'estudo' | 'quiz'> | 'desafio';
  label: string;
  notice?: string | null;
  /** Study mode: free navigation and a "show answer" button. */
  study?: boolean;
  onExit: () => void;
  onAgain?: () => void;
  againLabel?: string;
  onOutcome?: (o: Outcome) => void;
  exitLabel?: string;
}

export function PracticeRunner({ questions: served, ticket = null, mode, label, notice, study = false, onExit, onAgain, againLabel = 'Mais 10 questões', onOutcome, exitLabel = 'Mudar a escolha' }: Props) {
  const { record, user } = useAccount();
  const { questions, check, hand } = useRound(served, ticket);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => served.map(() => null));
  const [revealed, setRevealed] = useState<boolean[]>(() => served.map(() => false));
  const [problem, setProblem] = useState<string | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | 'waiting' | 'failed' | null>(null);
  const started = useRef(0);
  const [duration, setDuration] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    started.current = Date.now();
  }, []);

  const q = questions[index];
  const last = index === questions.length - 1;
  const pending = answers[index] !== null && !revealed[index];

  /** The bubble fills at once; the red pen comes as soon as the server has looked. */
  const choose = useCallback(
    async (choice: number | null) => {
      const at = index;
      setProblem(null);
      setAnswers(a => a.map((v, i) => (i === at ? choice : v)));
      try {
        const res = await check(at, choice);
        setAnswers(a => a.map((v, i) => (i === at ? res.choice : v)));
        setRevealed(r => r.map((v, i) => (i === at ? true : v)));
      } catch (e) {
        setAnswers(a => a.map((v, i) => (i === at ? null : v)));
        setProblem(messageOf(e));
      }
    },
    [check, index]
  );

  const send = useCallback(async () => {
    setOutcome('waiting');
    try {
      const out = await hand();
      setOutcome(out);
      if (out) onOutcome?.(out);
    } catch {
      setOutcome('failed');
    }
  }, [hand, onOutcome]);

  const finish = useCallback(() => {
    const ms = Date.now() - started.current;
    setDuration(ms);
    setDone(true);
    const r = scoreExam(questions, answers);
    const answered = study ? answers.filter(a => a !== null).length : r.total;
    if (answered > 0 && mode !== 'desafio') {
      void record({ mode, label, total: answered, correct: r.correct, durationMs: ms, byArea: r.byArea });
    }
    if (ticket) void send();
  }, [answers, label, mode, questions, record, send, study, ticket]);

  const go = useCallback((to: number) => {
    setIndex(to);
    setProblem(null);
    setPointed(null);
    sheetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    sheetRef.current?.focus({ preventScroll: true });
  }, []);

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

  const hits = questions.filter((x, i) => revealed[i] && answers[i] === x.correct).length;
  // The run up to this question. A miss shows the broken tally until you move on.
  const { run, broken } = useMemo(() => {
    let run = 0;
    let broken = false;
    for (let i = 0; i <= index; i++) {
      if (!revealed[i]) continue;
      if (answers[i] === questions[i].correct) {
        run = broken ? 1 : run + 1;
        broken = false;
      } else if (i === index) broken = true;
      else run = 0;
    }
    return { run, broken };
  }, [answers, index, questions, revealed]);

  if (done) {
    const r = scoreExam(questions, answers);
    const answered = answers.filter(a => a !== null).length;
    return (
      <ResultSheet
        title={r.correct === r.total ? 'Gabaritou.' : r.correct >= r.total * 0.7 ? 'Mandou bem.' : 'Bora revisar.'}
        questions={questions}
        answers={answers}
        total={study ? answered || r.total : r.total}
        durationMs={duration}
        byArea={r.byArea}
        saved={answered > 0 && mode !== 'desafio' ? (user ? 'account' : 'local') : null}
        outcome={outcome}
        onRetry={send}
        ticket={ticket}
        actions={
          <>
            {onAgain && (
              <button className='btn' onClick={onAgain}>
                {againLabel}
              </button>
            )}
            <button className='btn btn-ghost' onClick={onExit}>
              {exitLabel}
            </button>
          </>
        }
      />
    );
  }

  const state = revealed[index] ? (answers[index] === q.correct ? 'right' : answers[index] === null ? 'idle' : 'wrong') : pending ? 'waiting' : 'thinking';

  return (
    <div>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.desk}>
        <div className={s.bar}>
          <span>{label}</span>
          <div className={s.progress} role='progressbar' aria-label='Progresso' aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1}>
            {questions.map((item, i) => (
              <span key={item.id} data-on={answers[i] !== null} data-now={i === index} />
            ))}
          </div>
        </div>
        <Tally n={run} broken={broken} />
        <p className={s.hits}>
          <Rolling value={hits} />
          <span className='sr-only'>{hits}</span> {hits === 1 ? 'certa' : 'certas'}
        </p>
        <Buddy state={state} look={lookAtOption(answers[index] ?? pointed, q.alternatives.length)} />
      </div>
      <div className='sheet' ref={sheetRef} tabIndex={-1} style={{ scrollMarginTop: 170 }}>
        <div key={q.id} className={index > 0 ? s.dealt : undefined}>
          <QuestionView question={q} index={index} total={questions.length} selected={answers[index]} reveal={revealed[index]} disabled={pending} onSelect={choose} onPoint={setPointed} />
        </div>
        {problem && (
          <p className='form-error' role='alert' style={{ marginTop: 18 }}>
            {problem} Marque de novo.
          </p>
        )}
        <div className={s.nav}>
          <div>
            {study && index > 0 && (
              <button className='btn btn-ghost' onClick={() => go(index - 1)}>
                Anterior
              </button>
            )}
            {study && !revealed[index] && (
              <button className='btn btn-ghost' disabled={pending} onClick={() => void choose(null)}>
                Ver resposta
              </button>
            )}
          </div>
          <div>
            {(revealed[index] || study) && (
              <button className='btn' onClick={next}>
                {last ? 'Ver resultado' : study && !revealed[index] ? 'Pular' : 'Próxima'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
