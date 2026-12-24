'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition, useEffect, useState } from 'react';
import { BadgeStrip } from '@/components/badges/BadgeStrip';
import { CAST, Character, type BadgeId, type CastId } from '@/components/cast';
import { CastPicker, ProfileForm } from '@/components/ranking/ProfileForm';
import { Lost } from '@/components/site/Lost';
import { Sheet } from '@/components/ui/Sheet';
import { readLocalHistory, useAccount } from '@/lib/client/account';
import { api } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { useFavoritos } from '@/lib/client/favoritos';
import { setLook, useLook } from '@/lib/client/look';
import { AoVoltar } from '@/lib/client/online';
import { useMe } from '@/lib/client/useMe';
import { formatClock, percent } from '@/lib/game/scoring';
import { computeStats, type Stats } from '@/lib/game/stats';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import type { Attempt } from '@/lib/validation';
import s from './account.module.css';
import { Safety } from './Safety';

type Data = { status: 'loading' } | { status: 'error' } | { status: 'ready'; attempts: Attempt[]; stats: Stats };
const SHOWN = 8;

/** What it is comes in the page itself; only the number waits for the account. */
function Fitas({ quantas }: { quantas?: number }) {
  return (
    <section className={`card ${s.fitas}`} aria-labelledby='fitas'>
      <h2 id='fitas'>Favoritos</h2>
      <p className='muted'>Toque na fita de uma prova, de uma questão ou de um quiz e ela fica guardada aqui.</p>
      <Link className='btn soft' href='/favoritos'>
        {!quantas ? 'Abrir os favoritos' : quantas === 1 ? 'Abrir o meu favorito' : `Abrir os ${quantas} favoritos`}
      </Link>
    </section>
  );
}

export function AccountClient() {
  const { user, ready, signOut } = useAccount();
  const router = useRouter();
  const look = useLook();
  const { me, reload } = useMe();
  const { lista: favoritos } = useFavoritos();
  const [data, setData] = useState<Data>({ status: 'loading' });
  const [editing, setEditing] = useState(false);
  const [worn, setWorn] = useState<BadgeId | null | undefined>(undefined);
  const [all, setAll] = useState(false);
  const [imported, setImported] = useState(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
    setImported(Number(new URLSearchParams(window.location.search).get('importados')) || 0);
    setGone(new URLSearchParams(window.location.search).has('apagada'));
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!user) {
      const attempts = readLocalHistory();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setData({ status: 'ready', attempts, stats: computeStats(attempts) });
      return;
    }
    api<{ attempts: Attempt[]; stats: Stats }>('/api/progress').then(
      // The answer may already be here: drawn in pieces, so the page answers the finger meanwhile.
      d => startTransition(() => setData({ status: 'ready', ...d })),
      () => setData({ status: 'error' })
    );
  }, [ready, user]);

  if (data.status === 'loading')
    return (
      <div className='wrap page' style={{ minHeight: '125svh' }} aria-busy='true' aria-label='Abrindo o seu histórico'>
        <div className={`skel ${s.abrindo}`} />
        <div className={s.grid}>
          <div className={`skel ${s.faixa}`} />
          <Fitas />
          <div className='skel' />
        </div>
      </div>
    );
  if (data.status === 'error')
    return (
      <Lost
        alert
        who='tilt'
        state='wrong'
        title='Seu histórico não abriu.'
        actions={
          <button className='btn' onClick={() => window.location.reload()}>
            Tentar de novo
          </button>
        }
      >
        <AoVoltar faz={() => window.location.reload()} />
        Ele está guardado na sua conta. Confira a internet: quando ela voltar, ele abre sozinho.
      </Lost>
    );

  const { attempts, stats } = data;
  const view = me?.view ?? null;
  const areas = (Object.entries(stats.byArea).filter(([a]) => a in AREA_LABEL) as [Area, { correct: number; total: number }][]).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);
  const name = view?.nick ?? (user ? user.name.split(' ')[0] : CAST.find(c => c.id === look)!.name);

  return (
    <div className='wrap page'>
      {gone && !user && (
        <p className={`note ${s.note}`} role='status'>
          Sua conta foi apagada, com tudo o que estava nela.
        </p>
      )}
      {imported > 0 && <p className={`note ${s.note}`}>{imported === 1 ? 'Um resultado que estava' : `${imported} resultados que estavam`} neste navegador já estão na sua conta.</p>}

      <section className={s.me} style={paint(look)}>
        <div className={s.who}>
          <Character id={look} size='100%' follow worn={worn === undefined ? view?.worn : worn} />
        </div>
        <div className={s.say}>
          <h1>{name}</h1>
          <p>{user ? (view?.open ? 'Aparece no ranking público' : 'Fora do ranking público') : 'Sem conta, tudo fica só neste navegador'}</p>
          <div className={s.numbers}>
            <span>
              <b>{stats.correct.toLocaleString('pt-BR')}</b>
              {stats.correct === 1 ? 'acerto' : 'acertos'}
            </span>
            <span>
              <b>{percent(stats.correct, stats.questions)}%</b>de {stats.questions.toLocaleString('pt-BR')}
            </span>
            <span>
              <b>{me?.streak ?? 0}</b>
              {me?.streak === 1 ? 'dia seguido' : 'dias seguidos'}
            </span>
          </div>
          <div className='row'>
            {!user && (
              <Link className='btn' href='/cadastro'>
                Criar conta
              </Link>
            )}
            <button className={`btn ${user ? '' : s.clear}`} onClick={() => setEditing(true)}>
              {user ? 'Mudar perfil' : 'Trocar personagem'}
            </button>
            {!user && (
              <Link className={`btn ${s.clear}`} href='/entrar'>
                Entrar
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className={s.grid}>
        <div className={s.badges}>
          <BadgeStrip key={view ? Object.keys(view.badges).length : 'v'} me={view} onWorn={setWorn} />
        </div>

        <Fitas quantas={favoritos?.length} />

        <section className='card' aria-labelledby='areas'>
          <h2 id='areas'>Por área</h2>
          {areas.length === 0 ? (
            <>
              <p className='muted'>Faça dez questões e o seu acerto em cada área aparece aqui.</p>
              <Link className='btn' href='/treino?ja=1' style={{ marginTop: 18 }}>
                Começar
              </Link>
            </>
          ) : (
            <ul className={s.areas}>
              {areas.map(([a, v]) => (
                <li key={a}>
                  <span>{AREA_LABEL[a]}</span>
                  <strong>
                    {v.correct} de {v.total}
                  </strong>
                  <i style={{ '--v': v.correct / v.total } as React.CSSProperties} aria-hidden='true' />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`card ${s.wide}`} aria-labelledby='ultimas'>
          <h2 id='ultimas'>Últimas rodadas</h2>
          {attempts.length === 0 ? (
            <p className='muted'>Nenhuma ainda.</p>
          ) : (
            <>
              <ul className={s.history}>
                {attempts.slice(0, all ? 60 : SHOWN).map(a => (
                  <li key={a.id}>
                    <span>
                      {a.label}
                      <small>
                        {new Date(a.at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, {formatClock(a.durationMs / 1000)}
                        {a.outcome && `, ${a.outcome === 'win' ? 'você venceu' : a.outcome === 'loss' ? 'o robô venceu' : 'empate'}`}
                      </small>
                    </span>
                    <strong>
                      {a.correct}
                      <small> de {a.total}</small>
                    </strong>
                  </li>
                ))}
              </ul>
              {!all && attempts.length > SHOWN && (
                <button className='btn soft small' onClick={() => setAll(true)}>
                  Ver mais
                </button>
              )}
            </>
          )}
        </section>

        {user && (
          <Safety
            email={user.email}
            onOut={async () => {
              await signOut();
              router.push('/');
              router.refresh();
            }}
          />
        )}
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} label='Seu perfil'>
        <h2 style={{ fontSize: 28, marginBottom: 18 }}>{user ? 'Seu perfil' : 'Quem é você na turma?'}</h2>
        {view ? (
          <ProfileForm
            me={view}
            onSaved={() => {
              setEditing(false);
              reload();
              router.refresh();
            }}
          />
        ) : (
          <>
            <CastPicker legend='Escolha um personagem' value={look} onChange={(id: CastId) => setLook(id)} />
            <button className='btn wide' onClick={() => setEditing(false)}>
              Pronto
            </button>
          </>
        )}
      </Sheet>
    </div>
  );
}
