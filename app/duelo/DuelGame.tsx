'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QuestionView } from '@/components/quiz/QuestionView';
import { ResultSheet } from '@/components/quiz/ResultSheet';
import { useAccount } from '@/lib/client/account';
import {
  BOT_PROFILES,
  botMove,
  duelOutcome,
  ROUND_MS,
  roundPoints,
  type BotMove,
  type Difficulty,
} from '@/lib/game/bot';
import type { Question } from '@/lib/questions/types';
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
  difficulty: Difficulty;
  label: string;
  notice: string | null;
  onExit: () => void;
}

const seconds = (ms: number) =>
  (ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function DuelGame({
  questions,
  difficulty,
  label,
  notice,
  onExit,
}: Props) {
  const { record, user } = useAccount();
  const bot = BOT_PROFILES[difficulty];
  // Every bot move is decided before the first round, so it never reacts to the player.
  const [moves] = useState(() =>
    questions.map(q => botMove(q, difficulty, Math.random))
  );
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const roundStart = useRef(0);
  const saved = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const q = questions[round];
  const current = results[round];
  const revealed = !!current;

  useEffect(() => {
    if (revealed || done) return;
    roundStart.current = performance.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new round resets its clock
    setElapsed(0);
    const id = window.setInterval(
      () => setElapsed(performance.now() - roundStart.current),
      100
    );
    return () => window.clearInterval(id);
  }, [round, revealed, done]);

  const lock = useCallback(
    (choice: number | null) => {
      if (results[round]) return;
      const timeMs =
        choice === null
          ? ROUND_MS
          : Math.min(ROUND_MS, performance.now() - roundStart.current);
      const m = moves[round];
      setResults(r => [
        ...r,
        {
          choice,
          timeMs,
          points: roundPoints(choice === questions[round].correct, timeMs),
          bot: m,
          botPoints: roundPoints(m.correct, m.timeMs),
        },
      ]);
    },
    [moves, questions, results, round]
  );

  useEffect(() => {
    if (!revealed && !done && elapsed >= ROUND_MS) lock(null);
  }, [elapsed, revealed, done, lock]);

  const totals = useMemo(
    () =>
      results.reduce(
        (t, r) => ({ you: t.you + r.points, bot: t.bot + r.botPoints }),
        { you: 0, bot: 0 }
      ),
    [results]
  );

  const finish = useCallback(() => {
    setDone(true);
    if (saved.current) return;
    saved.current = true;
    const correct = results.filter(
      (r, i) => r.choice === questions[i].correct
    ).length;
    void record({
      mode: 'duelo',
      label: `Duelo contra ${bot.name} (${bot.label}), ${label}`,
      total: questions.length,
      correct,
      durationMs: Math.round(results.reduce((t, r) => t + r.timeMs, 0)),
      outcome: duelOutcome(totals.you, totals.bot),
    });
  }, [bot.label, bot.name, label, questions, record, results, totals]);

  const next = useCallback(
    () => (round === questions.length - 1 ? finish() : setRound(r => r + 1)),
    [finish, questions.length, round]
  );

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
    const correct = results.filter(
      (r, i) => r.choice === questions[i].correct
    ).length;
    return (
      <ResultSheet
        title={
          outcome === 'win'
            ? `Você venceu ${bot.name}.`
            : outcome === 'loss'
              ? `${bot.name} levou essa.`
              : 'Empate.'
        }
        correct={correct}
        total={questions.length}
        saved={user ? 'account' : 'local'}
        actions={
          <button className='btn btn-pen' onClick={onExit}>
            Novo duelo
          </button>
        }
      >
        <p style={{ marginTop: 18, fontSize: 20 }}>
          Placar final: <strong>você {totals.you}</strong> x{' '}
          <strong>
            {bot.name} {totals.bot}
          </strong>
          . {bot.name} acertou {results.filter(r => r.bot.correct).length} de{' '}
          {questions.length}.
        </p>
      </ResultSheet>
    );
  }

  const botAnswered = revealed || elapsed >= moves[round].timeMs;
  const hit = revealed && current.choice === q.correct;
  const dots = (who: 'you' | 'bot') =>
    questions.map((item, i) => {
      const r = results[i];
      const ok = r
        ? who === 'you'
          ? r.choice === item.correct
          : r.bot.correct
        : null;
      return (
        <span
          key={item.id}
          className={s.dot}
          data-r={ok === null ? undefined : ok ? 'hit' : 'miss'}
        />
      );
    });

  return (
    <div>
      {notice && <p className='notice'>{notice}</p>}
      <div className={s.sticky}>
      <div className={s.board} aria-label='Placar'>
        <div className={s.side}>
          <span className={s.name}>Você</span>
          <strong
            key={`y${totals.you}`}
            className={`${s.points} ${totals.you ? s.bump : ''}`}
          >
            {totals.you}
          </strong>
          <span className={s.dots} aria-hidden='true'>
            {dots('you')}
          </span>
        </div>
        <div className={s.vs} aria-hidden='true'>
          x
        </div>
        <div className={s.side}>
          <span className={s.name}>
            {bot.name}, robô {bot.label.toLowerCase()}
          </span>
          <strong
            key={`b${totals.bot}`}
            className={`${s.points} ${totals.bot ? s.bump : ''}`}
          >
            {totals.bot}
          </strong>
          <span className={s.dots} aria-hidden='true'>
            {dots('bot')}
          </span>
        </div>
      </div>
      <p className='sr-only' aria-live='polite'>
        {revealed
          ? `Rodada ${round + 1}: você ${current.points} pontos, ${bot.name} ${current.botPoints}. Placar ${totals.you} a ${totals.bot}.`
          : ''}
      </p>

      <div className={s.timer} aria-hidden='true'>
        <span
          style={{
            transform: `scaleX(${revealed ? 1 - current.timeMs / ROUND_MS : Math.max(0, 1 - elapsed / ROUND_MS)})`,
          }}
        />
      </div>
      <div className={s.status}>
        <span>
          Rodada {round + 1} de {questions.length}
          {!revealed && (
            <>, {Math.max(0, Math.ceil((ROUND_MS - elapsed) / 1000))} s</>
          )}
        </span>
        {botAnswered ? (
          <span className={s.botDone}>{bot.name} já marcou a resposta</span>
        ) : (
          <span className={s.thinking}>{bot.name} está pensando</span>
        )}
      </div>
      </div>

      <div
        key={round}
        className={`sheet ${s.round} ${revealed && !hit ? s.miss : ''}`}
      >
        {revealed && (
          <span
            className={`${s.float} ${hit ? '' : s.floatMiss}`}
            aria-hidden='true'
          >
            {hit
              ? `+${current.points}`
              : current.choice === null
                ? 'tempo!'
                : '+0'}
          </span>
        )}
        <QuestionView
          question={q}
          index={round}
          total={questions.length}
          selected={current?.choice ?? null}
          reveal={revealed}
          onSelect={lock}
        />
        {revealed && (
          <>
            <div className={s.reveal}>
              <div>
                <strong>Você:</strong>{' '}
                {current.choice === null
                  ? 'não respondeu a tempo'
                  : `${q.alternatives[current.choice].letter} em ${seconds(current.timeMs)} s`}
                , {current.points} pontos
              </div>
              <div>
                <strong>{bot.name}:</strong>{' '}
                {q.alternatives[current.bot.choice].letter} em{' '}
                {seconds(current.bot.timeMs)} s,{' '}
                {current.bot.correct ? 'acertou' : 'errou'}, {current.botPoints}{' '}
                pontos
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: 20,
              }}
            >
              <button className='btn btn-pen' onClick={next} autoFocus>
                {round === questions.length - 1
                  ? 'Ver o placar final'
                  : 'Próxima rodada'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
