'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Character } from '@/components/cast';
import { ProfileForm } from '@/components/ranking/ProfileForm';
import { api, messageOf } from '@/lib/client/api';
import { shareLink } from '@/lib/client/share';
import type { OwnView } from '@/lib/server/players';
import s from '../turmas.module.css';

const act = (code: string, body: object) => api(`/api/turmas/${code}`, { body });

export function JoinClass({ code, name, me }: { code: string; name: string; me: OwnView | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const join = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await act(code, { action: 'join' });
      router.refresh();
    } catch (e) {
      setProblem(messageOf(e));
      setBusy(false);
    }
  };
  return (
    <div className='wrap page'>
      <div className={s.join}>
        <div className={s.busts} aria-hidden='true'>
          <Character id='caramelo' size='36%' follow />
          <Character id='gotica' size='36%' follow />
          <Character id='descolado' size='36%' follow />
        </div>
        <section className={s.paper}>
          <h1 style={{ fontSize: 'clamp(30px, 5vw, 46px)' }}>{name} chamou você.</h1>
          <p className='muted'>Quem está na turma vê o seu apelido, o personagem e os acertos. Mais nada. Dá para sair quando quiser.</p>
          {problem && (
            <p className='error' role='alert'>
              {problem}
            </p>
          )}
          {!me ? (
            <>
              <Link className='btn wide' href={`/cadastro?volta=/turmas/${code}`}>
                Criar conta e entrar
              </Link>
              <Link className='btn soft wide' href={`/entrar?volta=/turmas/${code}`}>
                Já tenho conta
              </Link>
            </>
          ) : me.nick ? (
            <button className='btn wide' disabled={busy} onClick={() => void join()}>
              Entrar como {me.nick}
            </button>
          ) : (
            <ProfileForm me={me} inClass action='Entrar na turma' onSaved={() => void join()} />
          )}
        </section>
      </div>
    </div>
  );
}

/** The invitation, and the way out. */
export function ClassCard({ code, name, owner, alone }: { code: string; name: string; owner: boolean; alone: boolean }) {
  const router = useRouter();
  const [label, setLabel] = useState('Chamar a turma');
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section className='card'>
      <h2>{alone ? 'Falta o resto da turma' : 'Chame mais gente'}</h2>
      <p className='muted'>
        Quem tiver o link entra. O código é <strong style={{ color: 'var(--ink)' }}>{code}</strong>.
      </p>
      <div className={s.actions}>
        <button
          className='btn wide'
          onClick={async () => {
            const done = await shareLink(`${window.location.origin}/turmas/${code}`, `Entra na ${name} do QuizMaster.`);
            setLabel(done === 'copied' ? 'Link copiado' : done === 'shared' ? 'Mandado' : done === 'failed' ? 'Copie o endereço desta página' : 'Chamar a turma');
          }}
        >
          {label}
        </button>
        {leaving ? (
          <>
            <p className='note'>{owner ? 'Você criou esta turma: se sair, ela acaba para todo mundo. Não dá para desfazer.' : 'Você sai do ranking da turma. Para voltar, use o link de novo.'}</p>
            <button
              className='btn danger wide'
              onClick={async () => {
                try {
                  await act(code, { action: 'leave' });
                  router.push('/turmas');
                  router.refresh();
                } catch (e) {
                  setProblem(messageOf(e));
                }
              }}
            >
              {owner ? 'Acabar com a turma' : 'Sair da turma'}
            </button>
            <button className='btn soft wide' onClick={() => setLeaving(false)}>
              Ficar
            </button>
          </>
        ) : (
          <button className='btn soft wide' onClick={() => setLeaving(true)}>
            Sair da turma
          </button>
        )}
        {problem && (
          <p className='error' role='alert'>
            {problem}
          </p>
        )}
      </div>
    </section>
  );
}

/** Owner only. Two taps, because the person cannot come back by the same link. */
export function RemoveButton({ code, nick }: { code: string; nick: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <button
      className={s.remove}
      aria-label={sure ? `Confirmar: tirar ${nick} da turma` : `Tirar ${nick} da turma`}
      onBlur={() => setSure(false)}
      onClick={async () => {
        if (!sure) return setSure(true);
        try {
          await act(code, { action: 'remove', nick });
          router.refresh();
        } catch {
          setFailed(true);
        }
      }}
    >
      {failed ? 'Não deu' : sure ? 'Tirar mesmo?' : 'Tirar'}
    </button>
  );
}
