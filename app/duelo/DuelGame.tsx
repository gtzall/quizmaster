'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QuestionView } from '@/components/quiz/QuestionView';
import { ResultSheet } from '@/components/quiz/ResultSheet';
import { Rolling } from '@/components/quiz/Rolling';
import { useAccount } from '@/lib/client/account';
import { messageOf } from '@/lib/client/api';
import { useRound, type Outcome } from '@/lib/client/useRound';
import { BOT_PROFILES, duelOutcome, roundLimit, roundPoints, type BotMove, type Difficulty } from '@/lib/game/bot';
import type { Question } from '@/lib/questions/types';
import { RobotFace, type Mood } from './RobotFace';
import s from './duel.module.css';

interface RoundResult {
  choice: number | null;
  timeMs: number;
  points: number;
  bot: BotMove;
  botPoints: number;
}

interface Props {
  questions: Question[];
  ticket: string;
  /** When the robot marks each question. What it marks comes with the correction. */
  robotMs: number[];
  difficulty: Difficulty;
  label: string;
  notice: string | null;
  /** The cover is still closed: the first round waits. */
  waiting: boolean;
  onAgain: () => void;
  onExit: () => void;
}

const seconds = (ms: number) => (ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function DuelGame({ questions: served, ticket, robotMs, difficulty, label, notice, waiting, onAgain, onExit }: Props) {
  const { record, user } = useAccount();
  const bot = BOT_PROFILES[difficulty];
  const { questions, check, hand } = useRound(served, ticket);
  /** Marked and waiting for the correction. */
  const [held, setHeld] = useState<{ choice: number | null; timeMs: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Outcome | 'waiting' | 'failed' | null>(null);
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const roundStart = useRef(0);
  const saved = useRef(false);

  const q = questions[round];
  const limit = roundLimit(q);
  const current = results[round];
  const revealed = !!current;

  useEffect(() => {
    if (revealed || held || done || waiting) return;
    window.scrollTo({ top: 0 });
    roundStart.current = performance.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new round resets its clock
    setElapsed(0);
    const id = window.setInterval(() => setElapsed(performance.now() - roundStart.current), 100);
    return () => window.clearInterval(id);
  }, [round, revealed, held, done, waiting]);

  const lock = useCallback(
    async (choice: number | null, again?: { choice: number | null; timeMs: number }) => {
      if (results[round] || waiting || (held && !again)) return;
      // The clock stops at the click, not when the correction arrives.
      const mine = again ?? { choice, timeMs: choice === null ? limit : Math.min(limit, performance.now() - roundStart.current) };
      setHeld(mine);
      setProblem(null);
      try {
        const res = await check(round, mine.choice, mine.timeMs);
        const m = res.robot!;
        setResults(r => [
          ...r,
          {
            choice: res.choice,
            timeMs: mine.timeMs,
            points: roundPoints(res.choice === res.correct, mine.timeMs, limit),
            bot: m,
            botPoints: roundPoints(m.correct, m.timeMs, limit),
          },
        ]);
        setHeld(null);
      } catch (e) {
        setProblem(messageOf(e));
      }
    },
    [check, held, limit, results, round, waiting]
  );

  useEffect(() => {
     
    if (!revealed && !held && !done && elapsed >= limit) void lock(null);
  }, [elapsed, limit, revealed, held, done, lock]);

  const totals = useMemo(() => results.reduce((t, r) => ({ you: t.you + r.points, bot: t.bot + r.botPoints }), { you: 0, bot: 0 }), [results]);

  const send = useCallback(async () => {
    setAnswer('waiting');
    setAnswer(await hand().catch(() => 'failed' as const));
  }, [hand]);

  const finish = useCallback(() => {
    setDone(true);
    void send();
    window.scrollTo({ top: 0 });
    if (saved.current) return;
    saved.current = true;
    const correct = results.filter((r, i) => r.choice === questions[i].correct).length;
    void record({
      mode: 'duelo',
      label: `Duelo contra ${bot.name} (${bot.label}), ${label}`,
      total: questions.length,
      correct,
      durationMs: Math.round(results.reduce((t, r) => t + r.timeMs, 0)),
      outcome: duelOutcome(totals.you, totals.bot),
    });
  }, [bot.label, bot.name, label, questions, record, results, send, totals]);

  const next = useCallback(() => {
    if (round === questions.length - 1) return finish();
    setElapsed(0);
    setRound(r => r + 1);
  }, [finish, questions.length, round]);

  useEffect(() => {
    if (!revealed || done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, done, next]);

  if (done) {
    const outcome = duelOutcome(totals.you, totals.bot);
    return (
      <ResultSheet
        title={outcome === 'win' ? `Você venceu ${bot.name}!` : outcome === 'loss' ? `${bot.name} levou essa.` : 'Deu empate.'}
        questions={questions}
        answers={results.map(r => r.choice)}
        total={questions.length}
        saved={user ? 'account' : 'local'}
        outcome={answer}
        onRetry={send}
        ticket={ticket}
        actions={
          <>
            <button className='btn' onClick={onAgain}>
              Revanche
            </button>
            <button className='btn btn-ghost' onClick={onExit}>
              Trocar de robô
            </button>
          </>
        }
      >
        <p className={s.final}>
          <span>Você</span>
          <strong>{totals.you}</strong>
          <strong>{totals.bot}</strong>
          <span>
            {bot.name}, com {results.filter(r => r.bot.correct).length} de {questions.length}
          </span>
        </p>
      </ResultSheet>
    );
  }

  const botAnswered = revealed || (held?.timeMs ?? elapsed) >= robotMs[round];
  const mood: Mood = revealed ? (current.bot.correct ? 'acertou' : 'errou') : botAnswered ? 'marcou' : 'pensa';
  const left = revealed ? 1 - current.timeMs / limit : Math.max(0, 1 - elapsed / limit);
  const secondsLeft = Math.max(0, Math.ceil((limit - elapsed) / 1000));

  return (
    <div>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.sticky}>
        <div className={s.board}>
          <div className={s.side}>
            <span>Você</span>
            <strong className={s.points}>
              <Rolling value={totals.you} />
            </strong>
          </div>
          <div className={s.clock} role='timer' aria-live='off'>
            {revealed ? '' : `${secondsLeft} s`}
          </div>
          <div className={`${s.side} ${s.them}`}>
            <strong className={s.points}>
              <Rolling value={totals.bot} />
            </strong>
            <span>{bot.name}</span>
            <span className={s.face} data-mood={mood}>
              <RobotFace who={difficulty} mood={mood} size={50} />
            </span>
          </div>
        </div>
        {/* The time left is a pencil being used up. */}
        <div className={s.track} aria-hidden='true'>
          <span className={s.pencil} style={{ transform: `translateX(${(left - 1) * 100}%)` }} />
        </div>
      </div>
      <p className='sr-only' aria-live='polite'>
        {revealed ? `Rodada ${round + 1}: você fez ${current.points} pontos, ${bot.name} ${current.botPoints}. Placar ${totals.you} a ${totals.bot}.` : ''}
      </p>

      <div key={round} className='sheet'>
        <QuestionView question={q} index={round} total={questions.length} selected={current ? current.choice : (held?.choice ?? null)} reveal={revealed} disabled={!!held} onSelect={lock} />
        {problem && held && (
          <div role='alert' style={{ marginTop: 18 }}>
            <p className='form-error'>{problem}</p>
            <button className='btn' onClick={() => void lock(held.choice, held)}>
              Conferir de novo
            </button>
          </div>
        )}
        {revealed && (
          <div className={s.after}>
            <p>
              <strong>Você</strong> {current.choice === null ? 'deixou o tempo acabar' : `marcou ${q.alternatives[current.choice].letter} em ${seconds(current.timeMs)} s`}:{' '}
              {current.points} pontos.
            </p>
            <p>
              <strong>{bot.name}</strong> marcou {q.alternatives[current.bot.choice].letter} em {seconds(current.bot.timeMs)} s: {current.botPoints} pontos.
            </p>
            <button className='btn' onClick={next} autoFocus>
              {round === questions.length - 1 ? 'Ver a correção' : 'Próxima rodada'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
