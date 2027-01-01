'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Character, type CharacterState } from '@/components/cast';
import { Feedback } from '@/components/quiz/Feedback';
import { isLong, Options, Reading } from '@/components/quiz/QuestionView';
import { Result } from '@/components/quiz/Result';
import s from '@/components/quiz/runner.module.css';
import { Versus } from '@/components/quiz/Versus';
import { Why } from '@/components/quiz/Why';
import { useAnswersInSight } from '@/components/quiz/useAnswersInSight';
import { useFocusMode } from '@/components/site/Shell';
import { useAccount } from '@/lib/client/account';
import { messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { bringUp } from '@/lib/client/motion';
import type { SavedRound } from '@/lib/client/saved';
import { useRound } from '@/lib/client/useRound';
import { BOT_PROFILES, duelOutcome, roundLimit, roundPoints, type Difficulty } from '@/lib/game/bot';

const seconds = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;
/** Time to look up before the clock runs. */
const READY_MS = 900;

/** Ten short questions, the same clock for both. The robot chose before the first one. */
export function DuelGame({ initial, difficulty, onAgain, onExit }: { initial: SavedRound; difficulty: Difficulty; onAgain: () => void; onExit: (drop: boolean) => void }) {
  const { record, user } = useAccount();
  const look = useLook();
  const bot = BOT_PROFILES[difficulty];
  const { round, change, check, hand } = useRound(initial);
  const { questions, answers, revealed, index } = round;
  /** Marked and waiting for the correction. */
  const [held, setHeld] = useState<{ choice: number | null; timeMs: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  useFocusMode(!round.done);

  const q = questions[index];
  const limit = roundLimit(q);
  const shown = revealed[index];
  useAnswersInSight(stage, shown && !round.done, index);
  const robotMs = round.robotMs?.[index] ?? limit;

  useEffect(() => {
    if (shown || held || round.done) return;
    started.current = performance.now() + READY_MS;
    const tick = () => setElapsed(Math.max(0, performance.now() - started.current));
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [held, index, round.done, shown]);

  const lock = useCallback(
    async (choice: number | null, again?: { choice: number | null; timeMs: number }) => {
      if (shown || (held && !again)) return;
      // The clock stops at the click, not when the correction arrives.
      const mine = again ?? { choice, timeMs: choice === null ? limit : Math.max(0, Math.min(limit, performance.now() - started.current)) };
      setHeld(mine);
      setProblem(null);
      try {
        await check(index, mine.choice, mine.timeMs);
        setHeld(null);
      } catch (e) {
        setProblem(messageOf(e));
      }
    },
    [check, held, index, limit, shown]
  );
  useEffect(() => {
    if (!shown && !held && !round.done && elapsed >= limit) void lock(null);
  }, [elapsed, held, limit, lock, round.done, shown]);

  const rows = useMemo(
    () =>
      (round.duel ?? []).map((d, i) => {
        const l = roundLimit(questions[i]);
        return { ...d, points: roundPoints(answers[i] === questions[i].correct, d.timeMs, l), botPoints: roundPoints(d.bot.correct, d.bot.timeMs, l) };
      }),
    [answers, questions, round.duel]
  );
  const you = rows.reduce((n, r) => n + r.points, 0);
  const them = rows.reduce((n, r) => n + r.botPoints, 0);
  const now = rows[index];
  const last = index === questions.length - 1;

  const next = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setElapsed(0);
    if (!last) return change(r => ({ ...r, index: r.index + 1 }));
    change(r => ({ ...r, done: true, ms: Math.round(rows.reduce((n, x) => n + x.timeMs, 0)) }));
    void record({
      mode: 'duelo',
      label: `Duelo contra ${bot.name}`,
      total: questions.length,
      correct: answers.filter((a, i) => a === questions[i].correct).length,
      durationMs: Math.round(rows.reduce((n, x) => n + x.timeMs, 0)),
      outcome: duelOutcome(you, them),
    });
  }, [answers, bot.name, change, last, questions, record, rows, them, you]);

  useEffect(() => {
    if (!shown || round.done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, round.done, shown]);

  if (round.done) {
    const end = duelOutcome(you, them);
    const gap = Math.abs(you - them);
    const right = rows.filter(r => r.bot.correct).length;
    return (
      <Result
        round={round}
        change={change}
        hand={hand}
        account={!!user}
        title={end === 'win' ? `Você venceu por ${gap} pontos.` : end === 'loss' ? `${bot.name} levou por ${gap} pontos.` : 'Empate, ponto a ponto.'}
        onAgain={onAgain}
        againLabel='Revanche'
        onExit={() => onExit(true)}
        exitLabel={`${bot.name} acertou ${right}. Trocar de robô`}
        versus={
          <Versus
            titulo={end === 'draw' ? 'Empate' : end === 'win' ? 'Vitória sua' : `Vitória de ${bot.name}`}
            pe='Final'
            sides={[
              { look, name: 'Você', you: true, score: you, state: end === 'win' ? 'winner' : end === 'loss' ? 'wrong' : 'idle' },
              { look: bot.look, name: bot.name, robot: true, score: them, state: end === 'loss' ? 'winner' : end === 'win' ? 'wrong' : 'idle' },
            ]}
          />
        }
      />
    );
  }

  const robotDone = shown || (held?.timeMs ?? elapsed) >= robotMs;
  const mood = (right: boolean): CharacterState => (right ? 'right' : 'wrong');
  const mineRight = shown && answers[index] === q.correct;
  const left = shown ? 1 - now.timeMs / limit : Math.max(0, 1 - (held?.timeMs ?? elapsed) / limit);

  return (
    <div className={s.stage} style={paint(look)} data-long={isLong(q)} ref={stage}>
      <h1 className='sr-only'>{round.label}</h1>
      <div className={s.bar}>
        <button className={s.quit} onClick={() => onExit(false)}>
          Sair
        </button>
        <div className={`${s.track} ${s.time}`} role='timer' aria-label='Tempo' aria-live='off' data-late={left < 0.25 && !shown} style={{ '--at': left } as React.CSSProperties}>
          <i />
        </div>
        <span className={s.count}>
          {index + 1} de {questions.length}
        </span>
      </div>
      <Versus
        small
        sides={[
          { look, name: 'Você', you: true, score: you, state: shown ? mood(mineRight) : held ? 'waiting' : 'thinking' },
          { look: bot.look, name: robotDone && !shown ? 'Já marcou' : bot.name, robot: !robotDone || shown, score: them, state: shown ? mood(now.bot.correct) : robotDone ? 'waiting' : 'thinking' },
        ]}
      />
      <p className='sr-only' aria-live='polite'>
        {shown ? `Você fez ${now.points}, ${bot.name} fez ${now.botPoints}. Placar: ${you} a ${them}.` : ''}
      </p>
      {round.notice && index === 0 && <p className={`note ${s.notice}`}>{round.notice}</p>}
      <article key={q.id} className={s.cols} aria-labelledby={`q-${q.id}`}>
        <Reading question={q} index={index} />
        <div className={s.side}>
          <Options
            question={q}
            selected={shown ? answers[index] : (held?.choice ?? null)}
            reveal={shown}
            disabled={!!held}
            onSelect={c => void lock(c)}
            extra={i =>
              shown && now.bot.choice === i ? (
                <Character id={bot.look} size={38} label={`${bot.name} marcou esta`} />
              ) : null
            }
          />
          {problem && held && (
            <div className={s.problem} role='alert' ref={bringUp}>
              <p className='error'>{problem}</p>
              <button className='btn wide' style={{ marginTop: 10 }} onClick={() => void lock(held.choice, held)}>
                Conferir de novo
              </button>
            </div>
          )}
          <Feedback
            key={q.id}
            question={q}
            open={shown}
            choice={answers[index]}
            run={0}
            account={!!user}
            onde='duelo'
            onNext={next}
            nextLabel={last ? 'Ver o placar' : 'Próxima rodada'}
            title={shown ? (now.points > now.botPoints ? `Rodada sua: ${now.points} a ${now.botPoints}.` : now.points < now.botPoints ? `Rodada de ${bot.name}: ${now.botPoints} a ${now.points}.` : now.points ? 'Rodada empatada.' : 'Ninguém pontuou.') : ''}
            text={
              shown && (
                <>
                <p>
                  {answers[index] === null ? 'Seu tempo acabou' : `Você levou ${seconds(now.timeMs)}`}. {bot.name} marcou {q.alternatives[now.bot.choice]?.letter} em {seconds(now.bot.timeMs)}.
                </p>
                <Why question={q} />
                </>
              )
            }
          >
            <Character id={shown && now.botPoints > now.points ? bot.look : look} state={shown && !now.points && !now.botPoints ? 'wrong' : shown ? 'right' : 'thinking'} size='100%' look={{ x: -0.5, y: -0.4 }} />
          </Feedback>
        </div>
      </article>
    </div>
  );
}
