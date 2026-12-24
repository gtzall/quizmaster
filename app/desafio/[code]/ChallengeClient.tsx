'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CharacterId } from '@/components/cast';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { knownChallenges, rememberChallenge, type KnownChallenge } from '@/components/quiz/Result';
import { Host } from '@/components/quiz/Setup';
import { Versus } from '@/components/quiz/Versus';
import { api, messageOf } from '@/lib/client/api';
import { AoVoltar } from '@/lib/client/online';
import { avoidLook, useLook } from '@/lib/client/look';
import { dropRound } from '@/lib/client/saved';
import type { Outcome } from '@/lib/client/useRound';
import { useSession } from '@/lib/client/useSession';
import type { Comparison } from '@/lib/server/challenges';
import { Compare } from './Compare';
import s from './challenge.module.css';

interface Props {
  code: string;
  label: string;
  count: number;
  by: { nick: string | null; look: CharacterId };
  sender: boolean;
}

export function ChallengeClient({ code, label, count, by, sender }: Props) {
  const look = useLook();
  const { session, waiting, open, play, retry, leave } = useSession(`desafio-${code}`);
  const [known, setKnown] = useState<KnownChallenge | null>(null);
  const [data, setData] = useState<Comparison | null>(null);
  const [ended, setEnded] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!sender) avoidLook(by.look);
  }, [by.look, sender]);

  const load = useCallback(
    async (k: KnownChallenge | null) => {
      try {
        const got = await api<{ comparison: Comparison }>(`/api/desafios/${code}`, { headers: { ...(k?.pass ? { 'x-passe': k.pass } : {}), ...(k?.me ? { 'x-rodada': k.me } : {}) } });
        setData(got.comparison);
        setProblem(null);
      } catch (e) {
        setProblem(messageOf(e));
      }
    },
    [code]
  );

  useEffect(() => {
    const k = knownChallenges().find(c => c.code === code) ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    setKnown(k);
    if (k?.pass || sender) void load(k);
  }, [code, load, sender]);

  const onOutcome = useCallback(
    (o: Outcome) => {
      if (!o.challenge) return;
      const k = { code, pass: o.challenge.pass, me: o.challenge.me, mine: false };
      rememberChallenge(k);
      setKnown(k);
      setData(o.challenge.comparison);
      setEnded(true);
      dropRound(`desafio-${code}`);
    },
    [code]
  );

  const name = by.nick ?? 'Um amigo';
  if (data && (session.status === 'setup' || ended)) return <Compare code={code} data={data} known={known} sender={sender || !!known?.mine} onReload={() => void load(known)} />;

  return (
    <Host
      {...{ session, retry, leave }}
      setup={
        <div className={`wrap ${s.page}`}>
          <Versus
            sides={[
              { look, name: 'Você', you: true, score: null, state: 'thinking' },
              { look: by.look, name, score: null, state: 'waiting' },
            ]}
          />
          <section className={s.sheet}>
            <h1>{by.nick ? `${by.nick} desafiou você.` : 'Desafiaram você.'}</h1>
            <p className='muted'>
              As mesmas {count} questões para os dois. {label}. No fim, dá para ver quem acertou cada uma.
            </p>
            {problem && (known?.pass || sender) && (
              <p className='error' role='alert'>
                <AoVoltar faz={() => void load(known)} />
                {problem}{' '}
                <button className='link' onClick={() => void load(known)}>
                  Tentar de novo
                </button>
              </p>
            )}
            <div className='stack'>
              {waiting && (
                <button className='btn wide' onClick={() => play(waiting)}>
                  Continuar de onde parei
                </button>
              )}
              <button className={waiting ? 'btn soft wide' : 'btn wide'} onClick={() => open({ source: 'desafio', code }, 'desafio', `Desafio de ${by.nick ?? 'um amigo'}`)}>
                {waiting ? 'Começar do zero' : 'Aceitar o desafio'}
              </button>
            </div>
          </section>
        </div>
      }
    >
      {(round, run) => <PracticeRunner key={run} initial={round} onExit={leave} exitLabel='Voltar ao desafio' onOutcome={onOutcome} />}
    </Host>
  );
}
