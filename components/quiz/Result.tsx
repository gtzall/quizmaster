'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeRoom } from '@/components/badges/BadgeRoom';
import { inOrder, warmBlur } from '@/components/badges/BadgeStrip';
import { Badge, badgeById, Character, type BadgeId } from '@/components/cast';
import { Reportar } from '@/components/avisos/Reportar';
import { Columns, type Seat } from '@/components/ranking/Columns';
import { seatsOf } from '@/components/ranking/seats';
import { Sheet } from '@/components/ui/Sheet';
import { podeAvisar } from '@/lib/avisos';
import { useAccount } from '@/lib/client/account';
import { api, messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useLook } from '@/lib/client/look';
import { calm } from '@/lib/client/motion';
import { noteRound } from '@/lib/client/notebook';
import { dropRound, type SavedRound } from '@/lib/client/saved';
import { shareLink } from '@/lib/client/share';
import type { Outcome } from '@/lib/client/useRound';
import { POINTS_PER_HIT } from '@/lib/game/ranking';
import { formatClock, scoreExam } from '@/lib/game/scoring';
import { topicById } from '@/lib/questions/topics';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import type { RankingView } from '@/lib/server/players';
import { Cartao, Corretor, focar, useCorrecao, type Bolha } from './Cartao';
import { Options, Reading } from './QuestionView';
import s from './result.module.css';
import { Rolling } from './Rolling';
import { Why } from './Why';

interface Props {
  round: SavedRound;
  change: (next: (r: SavedRound) => SavedRound) => void;
  hand: () => Promise<Outcome | null>;
  study?: boolean;
  account: boolean;
  title?: string;
  onExit: () => void;
  exitLabel?: string;
  onAgain?: () => void;
  againLabel?: string;
  onOutcome?: (o: Outcome) => void;
  /** The exam: its sheet is corrected here, all at once. */
  prova?: boolean;
  /** Replaces the score panel: the duel and the challenge show two people. */
  versus?: React.ReactNode;
}

type Sent = Outcome | 'waiting' | 'failed' | null;

/** The end of a round: the score, your column growing, what was won and what to study next. */
export function Result({ round, change, hand, study = false, account, title, onExit, exitLabel = 'Voltar', onAgain, againLabel = 'Mais dez questões', onOutcome, prova = false, versus }: Props) {
  const { ready, record } = useAccount();
  const look = useLook();
  const { questions, answers } = round;
  const r = useMemo(() => scoreExam(questions, answers), [answers, questions]);
  const total = study ? Math.max(1, r.total - r.unanswered) : r.total;
  const [sent, setSent] = useState<Sent>(round.ticket ? 'waiting' : null);
  const [count, setCount] = useState(0);
  const [opened, setOpened] = useState<number | null>(null);
  const [won, setWon] = useState<BadgeId | null>(null);
  const once = useRef(false);
  const bolhas = useMemo(() => (prova ? bolhasDe(round) : []), [prova, round]);
  const correcao = useCorrecao(prova ? idDe(round) : null, questions.length);

  const send = useCallback(async () => {
    setSent('waiting');
    try {
      const out = await hand();
      setSent(out);
      if (out) onOutcome?.(out);
      // Points already with the account: nothing left to keep. A visitor's round
      // stays, so signing up right now still counts it.
      if (out?.score) dropRound(round.slot, round.at);
    } catch {
      setSent('failed');
    }
  }, [hand, onOutcome, round.at, round.slot]);

  useEffect(() => {
    if (!ready || once.current) return;
    once.current = true;
    if (!round.recorded) {
      change(x => ({ ...x, recorded: true }));
      const answered = r.total - r.unanswered;
      // A challenge is kept apart from your own history.
      if (answered && round.mode !== 'desafio' && round.mode !== 'duelo') void record({ mode: round.mode, label: round.label.slice(0, 120), total, correct: r.correct, durationMs: Math.min(round.ms ?? 0, 28_800_000), byArea: r.byArea });
      if (!account) noteRound(questions.map((q, i) => ({ id: q.id, area: q.area, topic: q.topic, right: answers[i] === q.correct, blank: answers[i] === null })));
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- handing in starts here, once
    if (round.ticket) void send();
  }, [account, answers, change, questions, r, ready, record, round, send, total]);

  useEffect(() => {
    if (sent !== 'failed') return;
    const again = () => void send();
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [send, sent]);

  // The score counts up while the character watches it.
  useEffect(() => {
    if (count >= r.correct) return;
    const id = window.setTimeout(() => setCount(calm() ? r.correct : count + 1), calm() ? 0 : count ? Math.min(140, 1100 / r.correct) : 380);
    return () => window.clearTimeout(id);
  }, [count, r.correct]);
  const over = prova ? correcao.fim : count >= r.correct;
  // The new medal finishes being made first: its sheet opens on a tap after that.
  const news = over && sent !== null && typeof sent === 'object' && !!sent.score?.badges.length;
  useEffect(() => (news ? warmBlur(1800) : undefined), [news]);

  const rate = r.correct / total;
  const heading = title ?? (r.correct === total ? 'Gabaritou.' : rate >= 0.7 ? 'Mandou bem.' : rate >= 0.4 ? 'No caminho.' : 'Hoje foi difícil.');
  const missed = questions.flatMap((q, i) => (answers[i] !== null && answers[i] !== q.correct ? [q] : []));
  const topics = useMemo(() => {
    const n = new Map<string, number>();
    for (const q of missed) if (q.topic) n.set(q.topic, (n.get(q.topic) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3).flatMap(([id, times]) => (topicById(id) ? [{ ...topicById(id)!, times }] : []));
  }, [missed]);
  const areas = (Object.entries(r.byArea) as [Area, { correct: number; total: number }][]).filter(([a]) => a !== 'geral');
  const score = sent && typeof sent === 'object' ? sent.score : null;

  return (
    <div className={`wrap ${s.page}`} style={paint(look)} data-corrigindo={prova && !over}>
      <div className={s.peak}>
        {prova ? (
          <Corretor look={look} bolhas={bolhas} tempos={correcao.tempos} certas={r.correct} total={total} state={r.correct === total ? 'winner' : rate >= 0.4 ? 'right' : 'wrong'} worn={score?.me.worn} />
        ) : versus ?? (
          <div className={s.panel}>
            <div className={s.who}>
              <Character id={look} size='100%' state={!over ? 'waiting' : r.correct === total ? 'winner' : rate >= 0.4 ? 'right' : 'wrong'} look={over ? undefined : { x: 0, y: 1 }} worn={score?.me.worn} />
            </div>
            <p className={s.score}>
              <Rolling value={count} />
              <span className='sr-only'>{r.correct}</span>
              <small>de {total}</small>
            </p>
          </div>
        )}
        <section className={s.sheet} aria-labelledby='resultado'>
          <h1 id='resultado' ref={correcao.chegou ? focar : undefined} tabIndex={-1}>
            {over ? heading : 'Corrigindo.'}
          </h1>
          <p className={prova ? `muted ${s.fato}` : 'muted'}>
            {round.label}
            {round.ms !== undefined && `, em ${formatClock(round.ms / 1000)}`}. Toque numa questão para rever.
          </p>
          {prova && (
            <span className='sr-only' role='status'>
              {over && `${heading} ${r.correct} de ${total}.`}
            </span>
          )}
          {prova ? <Cartao id={idDe(round)} bolhas={bolhas} tempos={correcao.tempos} onAbrir={setOpened} /> : <Dots round={round} onOpen={setOpened} upTo={over ? questions.length : 0} />}

          {(round.elsewhere || round.late) && <p className='note'>{round.elsewhere ? 'Esta prova já tinha sido entregue em outra aba. Valem as respostas de lá.' : 'O tempo acabou e a prova foi entregue com o que estava marcado.'}</p>}

          {sent === 'waiting' && account && <div className='skel' style={{ height: 52, margin: '14px 0' }} aria-label='Contando os pontos' />}
          {sent === 'failed' && (
            <p className='error' role='alert'>
              Seus acertos ainda não foram enviados.{' '}
              <button className='link' onClick={() => void send()}>
                Enviar de novo
              </button>
            </p>
          )}
          <div className={`stack ${s.actions}`}>
            {onAgain && (
              <button className='btn wide' onClick={onAgain}>
                {againLabel}
              </button>
            )}
            {sent && typeof sent === 'object' && sent.proof && round.mode !== 'desafio' && round.ticket && <Challenge ticket={round.ticket} proof={sent.proof} look={look} />}
            <button className='btn soft wide' onClick={onExit}>
              {exitLabel}
            </button>
          </div>
          {over && score?.badges.map(id => (
            <button key={id} className={s.won} onClick={() => setWon(id)}>
              <Badge id={id} size={112} nova />
              <span>
                <small>Conquista nova</small>
                {badgeById(id)?.name}
              </span>
            </button>
          ))}
          {score && score.counted && (score.free || score.repeated > 0) && (
            <p className='note'>
              {score.free
                ? `${round.slot === 'favoritas' ? 'Rever as favoritas' : 'Revisão'} não soma pontos no ranking, mas conta como dia de estudo.`
                : `${score.repeated === 1 ? 'Um acerto não somou' : `${score.repeated} acertos não somaram`} pontos: a resposta já tinha aparecido para você nesta semana.`}
            </p>
          )}
          {!account && ready && round.ticket && round.mode !== 'desafio' && round.slot !== 'revisao' && round.slot !== 'favoritas' && r.correct > 0 && (
            <p className='note'>
              Estes acertos ainda não estão no ranking.{' '}
              <Link href={`/cadastro?volta=${encodeURIComponent(window.location.pathname)}`}>Crie uma conta</Link> e eles entram, esta rodada também.
            </p>
          )}
        </section>
      </div>

      {score && score.gained > 0 && <Climb gained={score.gained} />}

      {(topics.length > 0 || missed.length > 0 || areas.length > 1) && (
        <div className={s.next}>
          {missed.length > 0 && (
            <section className='card'>
              <h2>O que estudar agora</h2>
              <p className='muted'>{missed.length === 1 ? 'A que você errou volta' : `As ${missed.length} que você errou voltam`} amanhã na revisão, e de novo daqui a alguns dias, até ficar fácil.</p>
              {topics.length > 0 && (
                <ul className={s.topics}>
                  {topics.map(t => (
                    <li key={t.id}>
                      <Link href={`/treino?assunto=${t.id}`}>
                        {t.label}
                        <small>
                          {t.times === 1 ? 'errou uma' : `errou ${t.times}`}, treinar só isso
                        </small>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {areas.length > 1 && (
            <section className='card'>
              <h2>Por área</h2>
              <ul className={s.areas}>
                {areas.map(([a, v]) => (
                  <li key={a}>
                    <span>{AREA_LABEL[a]}</span>
                    <strong>
                      {v.correct} de {v.total}
                    </strong>
                    <i style={{ '--v': over ? v.correct / v.total : 0 } as React.CSSProperties} aria-hidden='true' />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <Sheet open={opened !== null} onClose={() => setOpened(null)} label='Rever questão' tall>
        {opened !== null && (
          <div className={s.review}>
            <Reading question={questions[opened]} index={opened} />
            <Options question={questions[opened]} selected={answers[opened]} reveal onSelect={() => undefined} keyboard={false} />
            {(questions[opened].explanation || questions[opened].review) && (
              <div className='note'>
                <Why question={questions[opened]} />
              </div>
            )}
            <div className={s.steps}>
              <button className='btn soft' disabled={opened === 0} onClick={() => setOpened(opened - 1)}>
                Anterior
              </button>
              <button className='btn soft' disabled={opened === questions.length - 1} onClick={() => setOpened(opened + 1)}>
                Próxima
              </button>
            </div>
            {podeAvisar(questions[opened].id) && <Reportar key={questions[opened].id} sobre='questao' id={questions[opened].id} nome={`a questão ${opened + 1}`} onde='resultado' className={s.avisar} />}
          </div>
        )}
      </Sheet>
      <Sheet open={won !== null} onClose={() => setWon(null)} label='Conquista nova' tall>
        {won && score && <BadgeRoom me={score.me} list={inOrder(score.me.badges)} start={won} nova />}
      </Sheet>
    </div>
  );
}

export const idDe = (r: SavedRound) => `${r.slot} ${r.at}`;
/** The sheet of an exam: the letters marked and, once the key is here, how each one went. */
export const bolhasDe = ({ questions, answers, revealed }: SavedRound): Bolha[] =>
  questions.map((q, i) => ({
    n: i + 1,
    marca: answers[i] === null ? null : q.alternatives[answers[i]].letter,
    ...(revealed[i] ? { como: answers[i] === null ? 'branco' : answers[i] === q.correct ? 'certa' : 'errada', vale: answers[i] === q.correct, certa: q.alternatives[q.correct]?.letter } : {}),
  }));

/** One mark per question. Each opens its question. */
export function Dots({ round, onOpen, upTo, answers = round.answers, name }: { round: Pick<SavedRound, 'questions' | 'answers'>; onOpen?: (i: number) => void; upTo: number; answers?: (number | null)[]; name?: string }) {
  return (
    <ol className={s.dots} aria-label={name ?? 'Questões'}>
      {round.questions.map((q, i) => {
        const is = answers[i] === null ? 'blank' : answers[i] === q.correct ? 'right' : 'wrong';
        const say = `Questão ${i + 1}, ${is === 'right' ? 'certa' : is === 'wrong' ? 'errada' : 'em branco'}`;
        return (
          <li key={q.id} data-is={i < upTo ? is : undefined} style={{ transitionDelay: `${Math.min(i * 40, 900)}ms` }}>
            {onOpen ? <button aria-label={say} onClick={() => onOpen(i)} /> : <span className='sr-only'>{say}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Makes the link the first time it is asked for, then shares it. */
function Challenge({ ticket, proof, look }: { ticket: string; proof: string; look: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [label, setLabel] = useState('Desafiar um amigo');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    setProblem(null);
    try {
      let link = url;
      if (!link) {
        const made = await api<{ code: string; pass: string }>('/api/desafios', { body: { ticket, proof, look } });
        rememberChallenge({ code: made.code, pass: made.pass, mine: true });
        link = `${window.location.origin}/desafio/${made.code}`;
        setUrl(link);
      }
      const done = await shareLink(link, 'Fiz estas questões do ENEM. Quero ver você.');
      setLabel(done === 'copied' ? 'Link copiado' : done === 'shared' ? 'Mandado' : 'Desafiar um amigo');
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className='btn soft wide' disabled={busy} onClick={() => void go()}>
        {busy ? 'Montando o link' : label}
      </button>
      {url && <input className='input' readOnly value={url} aria-label='Link do desafio' onFocus={e => e.currentTarget.select()} />}
      {problem && (
        <p className='error' role='alert'>
          {problem}
        </p>
      )}
    </>
  );
}

export interface KnownChallenge {
  code: string;
  pass?: string;
  mine: boolean;
  /** Round id of your reply, so your own answers are marked. */
  me?: string;
}
const KNOWN = 'qm.desafios.v1';
export function knownChallenges(): KnownChallenge[] {
  try {
    return JSON.parse(localStorage.getItem(KNOWN) ?? '[]') as KnownChallenge[];
  } catch {
    return [];
  }
}
export function rememberChallenge(c: KnownChallenge) {
  try {
    localStorage.setItem(KNOWN, JSON.stringify([c, ...knownChallenges().filter(x => x.code !== c.code)].slice(0, 30)));
  } catch {
    // The link itself still works; only the list on this device misses it.
  }
}

/** Your column in this week's ranking, from where it was to where it is. */
function Climb({ gained }: { gained: number }) {
  const [view, setView] = useState<RankingView | null>(null);
  const [up, setUp] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    void api<RankingView>('/api/ranking').then(setView, () => undefined);
  }, []);
  const hits = gained / POINTS_PER_HIT;

  const [before, after] = useMemo((): [Seat[], Seat[]] => {
    if (!view) return [[], []];
    const after = seatsOf(view.board.semana);
    const me = after.find(x => x.you);
    if (!me) return [[], []];
    const was = me.hits - hits;
    const others = after.filter(x => !x.you);
    const at = others.filter(x => x.hits < was).length;
    const before = [...others.slice(0, at), { ...me, hits: was, position: was > 0 ? others.length - at + 1 : null, note: was > 0 ? undefined : 'de fora' }, ...others.slice(at)];
    // Everyone you passed moves one place back.
    const passed = new Set(others.filter(x => x.hits >= was && x.hits < me.hits).map(x => x.key));
    return [before.map(x => (passed.has(x.key) ? { ...x, position: x.position! - 1 } : x)), after];
  }, [hits, view]);

  // It waits until someone is looking.
  useEffect(() => {
    if (!after.length || !box.current) return;
    let id = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        id = window.setTimeout(() => setUp(true), calm() ? 0 : 700);
      },
      { threshold: 0.6 }
    );
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      window.clearTimeout(id);
    };
  }, [after.length]);

  if (!after.length) return null;
  const seats = up ? after : before;
  const me = seats.findIndex(x => x.you);
  return (
    <section ref={box} className={s.climb}>
      <h2>{hits === 1 ? 'Mais um acerto na semana' : `Mais ${hits} acertos na semana`}</h2>
      <p className='muted' role='status'>
        {up ? `Você está em ${seats[me].position}º.` : 'Subindo.'}
      </p>
      <Columns seats={seats.map(x => (x.you ? { ...x, state: up ? 'winner' : 'waiting' } : x))} centre={me} label='Seu lugar no ranking' className={s.stage} />
      <Link className='btn soft' href='/ranking'>
        Abrir o ranking
      </Link>
    </section>
  );
}
