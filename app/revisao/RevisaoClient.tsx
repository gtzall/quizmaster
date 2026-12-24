'use client';

import Link from 'next/link';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Host, Setup } from '@/components/quiz/Setup';
import { Lost } from '@/components/site/Lost';
import { AoVoltar } from '@/lib/client/online';
import { useMe } from '@/lib/client/useMe';
import { useSession } from '@/lib/client/useSession';
import { dayOf, shiftDay } from '@/lib/game/ranking';
import { REASONS } from '@/lib/game/review';
import { topicById } from '@/lib/questions/topics';
import { AREA_LABEL } from '@/lib/questions/types';
import s from './revisao.module.css';

const MAX = 20;

export function RevisaoClient() {
  const { me, failed, reload } = useMe();
  const { session, waiting, open, play, retry, leave } = useSession('revisao');
  const today = dayOf(new Date());
  const all = Object.values(me?.slips ?? {});
  const due = me?.due ?? [];
  const next = all.map(x => x.due).sort()[0];
  const nextDay = !next ? '' : next === shiftDay(today, 1) ? 'amanhã' : new Date(`${next}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' });
  const count = Math.min(MAX, due.length);

  const groups = new Map<string, { label: string; topic: string | null; n: number; due: number }>();
  for (const x of all) {
    const t = topicById(x.topic);
    const key = t?.id ?? x.area;
    const g = groups.get(key) ?? { label: t?.label ?? AREA_LABEL[x.area], topic: t?.id ?? null, n: 0, due: 0 };
    g.n++;
    if (x.due <= today) g.due++;
    groups.set(key, g);
  }
  const why = REASONS.map((r, i) => ({ r, n: all.filter(x => x.why === i).length })).sort((a, b) => b.n - a.n)[0];

  const back = (drop: boolean) => {
    leave(drop);
    reload();
  };

  return (
    <Host
      session={session}
      retry={retry}
      leave={leave}
      setup={
        failed ? (
          <Lost alert who='tilt' state='wrong' title='A revisão não abriu.' actions={<button className='btn' onClick={reload}>Tentar de novo</button>}>
            <AoVoltar faz={reload} />
            Confira a internet. As suas questões continuam guardadas.
          </Lost>
        ) : !me ? (
          <div className='wrap page' aria-busy='true' aria-label='Abrindo a revisão'>
            <div className='skel' style={{ height: 60, width: 'min(380px, 70%)', marginBottom: 24 }} />
            <div className='skel' style={{ height: 360, borderRadius: 38 }} />
          </div>
        ) : all.length === 0 ? (
          <Lost who='caramelo' state='idle' title='Nada para revisar.' actions={<Link className='btn' href='/treino?ja=1'>Responder dez questões</Link>}>
            Quando você errar uma questão, ela volta aqui no dia seguinte, depois em três dias e depois em sete, até você acertar as três vezes.
          </Lost>
        ) : due.length === 0 ? (
          <Lost who='caramelo' state='asleep' title={`Em dia. A próxima volta ${nextDay}.`} actions={<Link className='btn' href='/treino?ja=1'>Treinar outras dez</Link>}>
            {all.length === 1 ? 'Uma questão está guardada.' : `${all.length} questões estão guardadas.`} Espaçar é o que faz lembrar, então deixe descansar.
          </Lost>
        ) : (
          <Setup
            title='Revisão'
            lead='O que você errou volta no dia certo. Acertou três vezes, sai daqui.'
            who='caramelo'
            chosen={count === 1 ? 'Uma questão hoje' : `${count} questões hoje`}
            facts={[all.length > count ? `${all.length - count} esperando a vez` : 'e acabou']}
            action='Revisar agora'
            onStart={() => open({ source: 'revisao', mode: 'treino', ids: due.slice(0, MAX).join(','), count }, 'treino', 'Revisão das erradas')}
            waiting={waiting}
            onResume={play}
          >
            <div>
              <h2 className={s.h2}>Por assunto</h2>
              <ul className={s.groups}>
                {[...groups.values()]
                  .sort((a, b) => b.due - a.due || b.n - a.n)
                  .map(g => (
                    <li key={g.label}>
                      <span>{g.label}</span>
                      <small>{g.due ? `${g.due} hoje` : 'mais tarde'}</small>
                      {g.topic && <Link href={`/treino?assunto=${g.topic}`}>Treinar o assunto</Link>}
                    </li>
                  ))}
              </ul>
              {why.n > 1 && (
                <p className='note' style={{ marginTop: 16 }}>
                  O motivo que você mais marcou: {why.r.toLowerCase()}, {why.n} vezes.
                </p>
              )}
            </div>
          </Setup>
        )
      }
    >
      {(round, run) => <PracticeRunner key={run} initial={round} onExit={back} exitLabel='Voltar para a revisão' />}
    </Host>
  );
}
