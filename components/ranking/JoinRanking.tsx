'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { OwnView } from '@/lib/server/players';
import { ProfileForm } from './ProfileForm';
import s from './ranking.module.css';

/** The way in: an account, then a nickname and a character. */
export function JoinRanking({ me }: { me: OwnView | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(!me?.open);
  if (!me)
    return (
      <section>
        <h2 className={s.h2}>Quer o seu lápis aí?</h2>
        <p>Crie uma conta, escolha um personagem e um apelido. Seu nome e seu e-mail não aparecem.</p>
        <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className='btn' href='/cadastro?volta=/ranking'>
            Criar conta
          </Link>
          <Link className='btn btn-ghost' href='/entrar?volta=/ranking'>
            Já tenho
          </Link>
        </p>
      </section>
    );
  if (!editing)
    return (
      <section>
        <h2 className={s.h2}>Chame a turma</h2>
        <p>Crie uma turma e passe o link. O ranking dela é só de vocês.</p>
        <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className='btn' href='/turma'>
            Ver turmas
          </Link>
          <button className='btn btn-ghost' onClick={() => setEditing(true)}>
            Mudar apelido ou sair
          </button>
        </p>
      </section>
    );
  return (
    <section className='sheet'>
      <h2 className={s.h2}>{me.open ? 'Seu lápis' : 'Entre no ranking'}</h2>
      <ProfileForm
        me={{ ...me, open: me.nick ? me.open : true }}
        onSaved={() => {
          setEditing(false);
          router.refresh();
        }}
      />
    </section>
  );
}
