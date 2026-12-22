'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import type { OwnView } from '@/lib/server/players';
import { ProfileForm } from './ProfileForm';

/** The way in: an account, then a nickname and a character. */
export function JoinRanking({ me }: { me: OwnView | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  return (
    <section className='card'>
      {!me ? (
        <>
          <h2>Quer subir aqui?</h2>
          <p className='muted'>Com uma conta, seus acertos contam. Os outros só veem o apelido e o personagem que você escolher.</p>
          <p className='row' style={{ marginTop: 18 }}>
            <Link className='btn' href='/cadastro?volta=/ranking'>
              Criar conta
            </Link>
            <Link className='btn soft' href='/entrar?volta=/ranking'>
              Já tenho
            </Link>
          </p>
        </>
      ) : !me.open ? (
        <>
          <h2>Entre no ranking</h2>
          <p className='muted'>Escolha um apelido e um personagem. Seu nome e seu e-mail não aparecem.</p>
          <button className='btn' style={{ marginTop: 18 }} onClick={() => setEditing(true)}>
            Entrar no ranking
          </button>
        </>
      ) : (
        <>
          <h2>Chame a turma</h2>
          <p className='muted'>Crie uma turma e passe o link. O ranking dela é só de vocês.</p>
          <p className='row' style={{ marginTop: 18 }}>
            <Link className='btn' href='/turmas'>
              Ver turmas
            </Link>
            <button className='btn soft' onClick={() => setEditing(true)}>
              Mudar apelido ou sair
            </button>
          </p>
        </>
      )}
      {me && (
        <Sheet open={editing} onClose={() => setEditing(false)} label='Seu perfil no ranking'>
          <h2 style={{ fontSize: 28, marginBottom: 18 }}>{me.nick ? 'Seu perfil' : 'Entre no ranking'}</h2>
          <ProfileForm
            me={me}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          />
        </Sheet>
      )}
    </section>
  );
}
