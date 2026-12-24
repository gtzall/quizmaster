'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Character } from '@/components/cast';
import { useFocusMode } from '@/components/site/Shell';
import { Sheet } from '@/components/ui/Sheet';
import { useAccount } from '@/lib/client/account';
import { messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { pausa } from '@/lib/client/motion';
import type { SavedRound } from '@/lib/client/saved';
import { useRound, type Outcome } from '@/lib/client/useRound';
import { examDurationSeconds, formatClock } from '@/lib/game/scoring';
import { Entregando, guardarBolhas, VOO } from './Cartao';
import { isLong, isTyping, Options, Reading } from './QuestionView';
import { bolhasDe, idDe, Result } from './Result';
import s from './runner.module.css';

/** The exam: one clock, free navigation, and the correction only at the end. */
export function ExamRunner({ initial, onExit }: { initial: SavedRound; onExit: (drop: boolean) => void }) {
  const { user } = useAccount();
  const look = useLook();
  const { round, change, hand } = useRound(initial);
  const { questions, answers, index } = round;
  const total = examDurationSeconds(questions);
  // Counted from when it opened, so a refresh does not stop the clock.
  const since = useCallback(() => total - Math.floor((Date.now() - round.at) / 1000), [round.at, total]);
  const [left, setLeft] = useState(total);
  const [folha, setFolha] = useState(false);
  const [handing, setHanding] = useState<'no' | 'yes' | { error: string }>('no');
  const outcome = useRef<Outcome | null>(null);
  const graded = round.done && round.revealed.every(Boolean);
  // The bars come back with the tap that hands it in, not in the middle of the correction.
  useFocusMode(!round.done);

  const finish = useCallback(async () => {
    guardarBolhas(idDe(initial));
    setFolha(false);
    setHanding('yes');
    change(r => ({ ...r, done: true, late: r.late ?? since() <= 0, ms: r.ms ?? Math.min(Date.now() - r.at, total * 1000) }));
    try {
      outcome.current = await hand(pausa(VOO));
      if (!outcome.current?.keys) throw new Error('A correção não chegou. Tente de novo.');
      setHanding('no');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      setHanding({ error: messageOf(e) });
    }
  }, [change, hand, initial, since, total]);

  // Closed or refreshed before the correction arrived: it goes in now.
  const owed = useRef(initial.done && !initial.revealed.every(Boolean));
  useEffect(() => {
    if (!owed.current) return;
    owed.current = false;
    void finish();
  }, [finish]);

  // The connection came back: hand it in without asking.
  const stuck = typeof handing === 'object';
  useEffect(() => {
    if (!stuck) return;
    const again = () => void finish();
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [finish, stuck]);

  useEffect(() => {
    if (round.done) return;
    const tick = () => {
      const now = Math.max(0, since());
      setLeft(now);
      if (now === 0) void finish();
    };
    const first = window.setTimeout(tick);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [finish, round.done, since]);

  const go = useCallback(
    (to: number) => {
      change(r => ({ ...r, index: to }));
      setFolha(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [change]
  );
  const choose = useCallback((c: number) => change(r => ({ ...r, answers: r.answers.map((v, i) => (i === r.index ? c : v)) })), [change]);

  useEffect(() => {
    if (round.done) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowRight' && index < questions.length - 1) go(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, questions.length, round.done]);

  if (graded) {
    // Handing in twice is safe: the server counts a round once and gives the same answer.
    return <Result prova round={round} change={change} hand={async () => outcome.current ?? hand()} account={!!user} onExit={() => onExit(true)} exitLabel='Fazer outra prova' />;
  }
  if (round.done)
    return (
      <Entregando
        id={idDe(round)}
        look={look}
        bolhas={bolhasDe(round)}
        preso={stuck}
        titulo={stuck ? 'A prova ainda está com você.' : handing === 'no' ? 'Falta entregar.' : 'Corrigindo.'}
        acoes={
          handing !== 'yes' && (
            <button className='btn' onClick={() => void finish()}>
              Entregar {stuck ? 'de novo' : 'agora'}
            </button>
          )
        }
      >
        {typeof handing === 'object' ? `${handing.error} ` : round.late ? 'O tempo acabou. ' : ''}Suas respostas estão guardadas neste navegador.
      </Entregando>
    );

  const q = questions[index];
  const marked = answers.filter(a => a !== null).length;
  const blank = questions.length - marked;

  return (
    <div className={s.stage} style={paint(look)} data-long={isLong(q)}>
      <h1 className='sr-only'>{round.label}</h1>
      <div className={s.bar}>
        <button className={s.quit} onClick={() => onExit(false)}>
          Sair
        </button>
        <div className={s.track} role='progressbar' aria-label='Questões marcadas' aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={marked} style={{ '--at': marked / questions.length } as React.CSSProperties}>
          <i />
          <span className={s.rider}>
            <Character id={look} state='thinking' size={52} look={{ x: -0.7, y: 0.3 }} />
          </span>
        </div>
        <span className={s.clock} role='timer' aria-live='off' data-late={left < 300}>
          {formatClock(left)}
        </span>
      </div>
      <p className='sr-only' aria-live='polite'>
        {left < 300 && left > 0 ? 'Faltam menos de cinco minutos.' : ''}
      </p>
      {round.notice && index === 0 && <p className={`note ${s.notice}`}>{round.notice}</p>}

      <article key={q.id} className={s.cols} aria-labelledby={`q-${q.id}`}>
        <Reading question={q} index={index} />
        <div className={s.side}>
          <Options question={q} selected={answers[index]} reveal={false} onSelect={choose} />
          <div className={s.turn}>
            <button className='btn soft' aria-label='Questão anterior' disabled={index === 0} onClick={() => go(index - 1)}>
              Anterior
            </button>
            <button className='btn soft' onClick={() => setFolha(true)} aria-label={`Folha de respostas, ${marked} de ${questions.length} marcadas`}>
              {index + 1} de {questions.length}
            </button>
            <button className='btn' onClick={() => (index < questions.length - 1 ? go(index + 1) : setFolha(true))}>
              {index < questions.length - 1 ? 'Próxima' : 'Entregar'}
            </button>
          </div>
        </div>
      </article>

      <Sheet open={folha} onClose={() => setFolha(false)} label='Folha de respostas'>
        <div style={paint(look)}>
          <h2 style={{ fontSize: 28 }}>Suas respostas</h2>
          <p className='muted' style={{ marginTop: 6 }}>
            {blank ? `Falta marcar ${blank}. Em branco não soma acerto.` : 'Tudo marcado.'}
          </p>
          <ol className={s.answers}>
            {questions.map((item, i) => {
              const a = answers[i];
              return (
                <li key={item.id}>
                  <button data-bolha={i + 1} data-marked={a !== null} aria-current={i === index} aria-label={`Questão ${i + 1}, ${a === null ? 'em branco' : `marcada ${item.alternatives[a].letter}`}`} onClick={() => go(i)}>
                    {a === null ? i + 1 : item.alternatives[a].letter}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className='stack'>
            <button className='btn wide' onClick={() => void finish()}>
              {blank ? 'Entregar assim mesmo' : 'Entregar a prova'}
            </button>
            <button className='btn soft wide' onClick={() => setFolha(false)}>
              Continuar
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
