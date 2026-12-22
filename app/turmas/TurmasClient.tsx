'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CAST, Character } from '@/components/cast';
import { ProfileForm } from '@/components/ranking/ProfileForm';
import { Choices } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { api, messageOf } from '@/lib/client/api';
import { CLASS_NAMES } from '@/lib/game/classes';
import type { OwnView } from '@/lib/server/players';
import s from './turmas.module.css';

const NAMES = CLASS_NAMES.map((label, i) => ({ value: String(i), label }));

export function TurmasClient({ me, classes }: { me: OwnView | null; classes: { code: string; name: string; owner: boolean }[] }) {
  const router = useRouter();
  const [making, setMaking] = useState(false);
  const [name, setName] = useState('0');
  const [named, setNamed] = useState(!!me?.nick);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [bad, setBad] = useState(false);

  async function create() {
    setBusy(true);
    setProblem(null);
    try {
      const made = await api<{ code: string }>('/api/turmas', { body: { name: Number(name) } });
      router.push(`/turmas/${made.code}`);
    } catch (e) {
      setProblem(messageOf(e));
      setBusy(false);
    }
  }
  function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = /([2-9a-hjkmnp-z]{10})\/?$/.exec(String(new FormData(e.currentTarget).get('codigo')).toLowerCase().replace(/[\s-]/g, ''))?.[1];
    if (!code) return setBad(true);
    router.push(`/turmas/${code}`);
  }

  return (
    <div className={s.grid}>
      <section className={s.crowd}>
        <div className={s.busts} aria-hidden='true'>
          {['nerd', 'estilosa', 'bruxa', 'skatista'].map(id => (
            <Character key={id} id={CAST.find(c => c.id === id)!.id} size='31%' follow />
          ))}
        </div>
        <div className={s.paper}>
          <h2>{classes.length ? 'Mais uma turma' : 'Monte a sua turma'}</h2>
          <p className='muted'>Você cria, manda o link no grupo e cada um entra com um apelido. Até 45 pessoas.</p>
          {me ? (
            <button className='btn wide' onClick={() => setMaking(true)}>
              Criar turma
            </button>
          ) : (
            <Link className='btn wide' href='/cadastro?volta=/turmas'>
              Criar conta e montar a turma
            </Link>
          )}
          <form onSubmit={enter} className={s.code}>
            <label htmlFor='codigo'>Tem o link ou o código?</label>
            <input className='input' id='codigo' name='codigo' placeholder='Cole aqui' autoComplete='off' required onChange={() => setBad(false)} aria-invalid={bad} />
            <button className='btn soft'>Entrar</button>
          </form>
          {bad && (
            <p className='error' role='alert'>
              O código tem dez letras e números. Confira se veio inteiro.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby='suas'>
        <h2 id='suas' className={s.h2}>
          Suas turmas
        </h2>
        {classes.length === 0 ? (
          <p className='note'>{me ? 'Nenhuma ainda. Crie uma ou peça o link para quem já tem.' : 'Entre na sua conta para ver as turmas em que você está.'}</p>
        ) : (
          <ul className={s.list}>
            {classes.map(c => (
              <li key={c.code}>
                <Link href={`/turmas/${c.code}`}>
                  {c.name}
                  <small>{c.owner ? 'você criou' : 'você participa'}</small>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {me && (
        <Sheet open={making} onClose={() => setMaking(false)} label='Criar turma'>
          {!named ? (
            <>
              <h2 style={{ fontSize: 28, marginBottom: 18 }}>Antes, quem é você na turma?</h2>
              <ProfileForm me={me} inClass action='Continuar' onSaved={() => setNamed(true)} />
            </>
          ) : (
            <div style={{ display: 'grid', gap: 18 }}>
              <h2 style={{ fontSize: 28 }}>Que nome combina?</h2>
              <Choices name='nome' legend='Os nomes vêm prontos, para ninguém escrever o que não deve.' options={NAMES} value={name} onChange={setName} />
              {problem && (
                <p className='error' role='alert'>
                  {problem}
                </p>
              )}
              <button className='btn wide' disabled={busy} onClick={() => void create()}>
                Criar {CLASS_NAMES[Number(name)]}
              </button>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
