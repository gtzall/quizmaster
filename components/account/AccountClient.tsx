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
        <button className='btn' onClick={() => window.location.reload()}>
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

      {attempts.length === 0 ? (
        <div className='sheet'>
          <h2 className={s.h2}>Nenhuma prova corrigida ainda.</h2>
          <p>Faça um treino de dez questões e a nota aparece aqui.</p>
          <Link className='btn' href='/treino'>
            Começar um treino
          </Link>
        </div>
      ) : (
        <div className={`sheet ${s.cols}`}>
          <section aria-labelledby='por-area'>
            <h2 id='por-area' className={s.h2}>
              Notas
            </h2>
            <table className={s.report}>
              <thead>
                <tr>
                  <th scope='col'>Área</th>
                  <th scope='col'>Certas</th>
                  <th scope='col'>Acerto</th>
                </tr>
              </thead>
              <tbody>
                {areas.map(([area, v]) => (
                  <tr key={area}>
                    <th scope='row'>{AREA_LABEL[area]}</th>
                    <td>
                      {v.correct} de {v.total}
                    </td>
                    <td className={s.grade}>{percent(v.correct, v.total)}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope='row'>Tudo, em {stats.attempts === 1 ? 'uma sessão' : `${stats.attempts} sessões`}</th>
                  <td>
                    {stats.correct} de {stats.questions}
                  </td>
                  <td className={s.grade}>{percent(stats.correct, stats.questions)}%</td>
                </tr>
              </tfoot>
            </table>
            {stats.duels.win + stats.duels.loss + stats.duels.draw > 0 && (
              <p style={{ marginTop: 22 }}>
                Duelos: {stats.duels.win} {stats.duels.win === 1 ? 'vitória' : 'vitórias'}, {stats.duels.loss} {stats.duels.loss === 1 ? 'derrota' : 'derrotas'}
                {stats.duels.draw > 0 && ` e ${stats.duels.draw} ${stats.duels.draw === 1 ? 'empate' : 'empates'}`}.
              </p>
            )}
          </section>
          <section aria-labelledby='historico'>
            <h2 id='historico' className={s.h2}>
              Últimas sessões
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
