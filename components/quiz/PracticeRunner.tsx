'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Character, type CharacterState, type Look } from '@/components/cast';
import { useFocusMode } from '@/components/site/Shell';
import { useAccount } from '@/lib/client/account';
import { messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { bringUp, calm } from '@/lib/client/motion';
import type { SavedRound } from '@/lib/client/saved';
import { useAnswersInSight } from './useAnswersInSight';
import { ondeDaRodada } from '@/lib/avisos';
import { useRound, type Outcome } from '@/lib/client/useRound';
import { Feedback } from './Feedback';
import { Onda, type Origem } from './Onda';
import { isLong, Options, Reading } from './QuestionView';
import { Result } from './Result';
import s from './runner.module.css';

interface Props {
  initial: SavedRound;
  /** Study mode: free navigation and a button to see the answer. */
  study?: boolean;
  onExit: (drop: boolean) => void;
  exitLabel?: string;
  onAgain?: () => void;
  againLabel?: string;
  onOutcome?: (o: Outcome) => void;
}

/** Down the list, towards the text. */
const lookAt = (i: number | null, n: number): Look => (i === null ? { x: -0.7, y: -0.5 } : { x: -0.8, y: -0.7 + (0.9 * i) / Math.max(1, n - 1) });

export function PracticeRunner({ initial, study = false, onExit, exitLabel, onAgain, againLabel, onOutcome }: Props) {
  const { user } = useAccount();
  const look = useLook();
  const { round, change, check, hand } = useRound(initial);
  const { questions, answers, revealed, index } = round;
  /** Marked and waiting for the correction. */
  const [held, setHeld] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [hurt, setHurt] = useState(false);
  const [onda, setOnda] = useState<Origem | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const since = useRef(0);
  useFocusMode(!round.done);

  useEffect(() => {
    since.current = Date.now();
  }, [index]);

  const q = questions[index];
  const last = index === questions.length - 1;
  const shown = revealed[index];

  /** The mark shows at once; the correction comes as soon as the server has looked. */
  const choose = useCallback(
    async (choice: number | null) => {
      if (busy) return;
      setProblem(null);
      setHeld(choice);
      setBusy(true);
      try {
        const { correct } = await check(index, choice, Date.now() - since.current);
        const bubble = choice === correct && !calm() ? top.current?.querySelector('[aria-pressed="true"] i')?.getBoundingClientRect() : undefined;
        if (bubble) setOnda({ x: bubble.x + bubble.width / 2, y: bubble.y + bubble.height / 2, curta: index > 0 && answers[index - 1] === questions[index - 1].correct });
      } catch (e) {
        setProblem(messageOf(e));
      } finally {
        setHeld(null);
        setBusy(false);
      }
    },
    [answers, busy, check, index, questions]
  );

  const go = useCallback(
    (to: number) => {
      setProblem(null);
      setPointed(null);
      setOnda(null);
      change(r => ({ ...r, index: to }));
      window.scrollTo({ top: 0, behavior: 'instant' });
      top.current?.focus({ preventScroll: true });
    },
    [change]
  );
  const finish = useCallback(() => {
    change(r => ({ ...r, done: true, ms: r.ms ?? Date.now() - r.at }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [change]);
  const next = useCallback(() => (last ? finish() : go(index + 1)), [finish, go, index, last]);

  useEffect(() => {
    if (round.done || !shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.target instanceof HTMLButtonElement || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, round.done, shown]);

  useAnswersInSight(top, shown && !round.done, index);

  /** Right answers in a row up to here. */
  const run = useMemo(() => {
    let n = 0;
    for (let i = index; i >= 0 && revealed[i] && answers[i] === questions[i].correct; i--) n++;
    return n;
  }, [answers, index, questions, revealed]);

  if (round.done) return <Result round={round} change={change} hand={hand} study={study} account={!!user} onExit={() => onExit(true)} exitLabel={exitLabel} onAgain={onAgain} againLabel={againLabel} onOutcome={onOutcome} />;

  const right = shown && answers[index] === q.correct;
  const state: CharacterState = shown ? (right ? 'right' : answers[index] === null ? 'idle' : 'wrong') : hurt ? 'waiting' : 'thinking';
  const done = index + (shown ? 1 : 0);
  const long = isLong(q);

  return (
    <div className={s.stage} style={paint(look)} data-long={long} ref={top} tabIndex={-1}>
      {onda && <Onda {...onda} />}
      <h1 className='sr-only'>{round.label}</h1>
      <div className={s.bar}>
        <button className={s.quit} onClick={() => onExit(false)} onPointerEnter={() => setHurt(true)} onPointerLeave={() => setHurt(false)}>
          Sair
        </button>
        <div className={s.track} role='progressbar' aria-label='Progresso' aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={done} style={{ '--at': done / questions.length } as React.CSSProperties}>
          <i />
          <span className={s.rider}>
            <Character id={look} state={state} size={52} look={shown ? undefined : lookAt(held ?? pointed, q.alternatives.length)} />
          </span>
        </div>
        <span className={s.count}>
          {index + 1} de {questions.length}
        </span>
      </div>
      {round.notice && index === 0 && <p className={`note ${s.notice}`}>{round.notice}</p>}

      <article key={q.id} className={s.cols} aria-labelledby={`q-${q.id}`}>
        <Reading question={q} index={index} />
        <div className={s.side}>
          <Options question={q} selected={shown ? answers[index] : held} reveal={shown} disabled={busy} onSelect={choose} onPoint={setPointed} />
          {!shown && <p className={s.keys}>Pelo teclado: A a {q.alternatives.at(-1)?.letter} para marcar, Enter para seguir.</p>}
          {problem && (
            <p className={`error ${s.problem}`} role='alert' ref={bringUp}>
              {problem}
            </p>
          )}
          {study && !shown && (
            <div className={s.free}>
              {index > 0 && (
                <button className='btn soft small' onClick={() => go(index - 1)}>
                  Anterior
                </button>
              )}
              <button className='btn soft small' disabled={busy} onClick={() => void choose(null)}>
                Ver resposta
              </button>
              <button className='btn soft small' onClick={next}>
                {last ? 'Terminar' : 'Pular'}
              </button>
            </div>
          )}
          <Feedback key={q.id} question={q} open={shown} choice={answers[index]} run={run} account={!!user} onde={ondeDaRodada(round.slot)} onNext={next} nextLabel={last ? 'Ver resultado' : 'Próxima questão'}>
            <Character id={look} state={state} size='100%' look={shown ? { x: -0.5, y: -0.4 } : lookAt(held ?? pointed, q.alternatives.length)} />
          </Feedback>
        </div>
      </article>
    </div>
  );
}
