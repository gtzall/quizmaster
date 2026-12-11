'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { readLocalHistory, useAccount } from '@/lib/client/account';
import { computeStats, type Stats } from '@/lib/game/stats';
import { formatClock, percent } from '@/lib/game/scoring';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import type { Attempt, Mode } from '@/lib/validation';
import s from './account.module.css';

const MODE_LABEL: Record<Mode, string> = { prova: 'Prova', treino: 'Treino', estudo: 'Estudo', duelo: 'Duelo', quiz: 'Quiz' };

type Data = { status: 'loading' } | { status: 'error' } | { status: 'ready'; attempts: Attempt[]; stats: Stats };

export function AccountClient() {
  const { user, ready, signOut } = useAccount();
  const router = useRouter();
  const imported = useSearchParams().get('importados');
  const [data, setData] = useState<Data>({ status: 'loading' });

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      const attempts = readLocalHistory();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setData({ status: 'ready', attempts, stats: computeStats(attempts) });
      return;
    }
    fetch('/api/progress')
      .then(r => (r.ok ? (r.json() as Promise<{ attempts: Attempt[]; stats: Stats }>) : Promise.reject(new Error())))
      .then(d => setData({ status: 'ready', ...d }))
      .catch(() => setData({ status: 'error' }));
  }, [ready, user]);

  if (data.status === 'loading') {
    return (
      <div aria-busy='true' aria-label='Carregando histórico'>
        <div className='skel' style={{ height: 90, marginBottom: 30 }} />
        <div className='skel' style={{ height: 260 }} />
      </div>
    );
  }
  if (data.status === 'error') {
    return (
      <div className='sheet' role='alert'>
        <p>Não conseguimos carregar seu histórico agora.</p>
        <button className='btn' onClick={() => router.refresh()}>
          Tentar de novo
        </button>
      </div>
    );
  }

  const { attempts, stats } = data;
  const areas = Object.entries(stats.byArea).filter(([a]) => a in AREA_LABEL) as [Area, { correct: number; total: number }][];

  return (
    <>
      {imported && <p className='notice'>Trouxemos {imported} resultado(s) que estavam neste navegador para a sua conta.</p>}
      {!user && (
        <div className='notice'>
          Você está sem conta: este histórico fica só neste navegador. <Link href='/cadastro'>Crie uma conta</Link> ou{' '}
          <Link href='/entrar'>entre</Link> para guardar.
        </div>
      )}

      <div className={s.tiles}>
        <div className={s.tile}>
          <strong>{stats.questions}</strong> questões respondidas
        </div>
        <div className={s.tile}>
          <strong>{percent(stats.correct, stats.questions)}%</strong> de acerto
        </div>
        <div className={s.tile}>
          <strong>{stats.attempts}</strong> sessões
        </div>
        <div className={s.tile}>
          <strong>
            {stats.duels.win}
            <span className='muted' style={{ fontSize: '0.5em' }}>
              {' '}
              x {stats.duels.loss}
            </span>
          </strong>
          duelos ganhos e perdidos
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className='sheet'>
          <h2 className={s.h2}>Nada por aqui ainda.</h2>
          <p>Faça um treino de dez questões e o resultado aparece aqui.</p>
          <Link className='btn btn-pen' href='/treino'>
            Começar um treino
          </Link>
        </div>
      ) : (
        <div className={s.cols}>
          <section aria-labelledby='por-area'>
            <h2 id='por-area' className={s.h2}>
              Acerto por área
            </h2>
            {areas.length === 0 && <p className='muted'>Responda questões do ENEM para ver por área.</p>}
            {areas.map(([area, v]) => (
              <div key={area} className={s.area}>
                <span>{AREA_LABEL[area]}</span>
                <strong>{percent(v.correct, v.total)}%</strong>
                <span className={s.bar} aria-hidden='true'>
                  <span style={{ width: `${percent(v.correct, v.total)}%` }} />
                </span>
              </div>
            ))}
          </section>
          <section aria-labelledby='historico'>
            <h2 id='historico' className={s.h2}>
              Histórico
            </h2>
            <ul className={s.history}>
              {attempts.slice(0, 30).map(a => (
                <li key={a.id}>
                  <span>
                    {MODE_LABEL[a.mode]}: {a.label}
                  </span>
                  <strong>
                    {a.correct}/{a.total}
                  </strong>
                  <small>
                    {new Date(a.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}, {formatClock(a.durationMs / 1000)}
                    {a.outcome && `, ${a.outcome === 'win' ? 'vitória' : a.outcome === 'loss' ? 'derrota' : 'empate'}`}
                  </small>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {user && (
        <div className={s.actions}>
          <Link className='btn' href='/meus-quizzes'>
            Meus quizzes
          </Link>
          <button
            className='btn btn-ghost'
            onClick={async () => {
              await signOut();
              router.push('/');
              router.refresh();
            }}
          >
            Sair da conta
          </button>
        </div>
      )}
    </>
  );
}
