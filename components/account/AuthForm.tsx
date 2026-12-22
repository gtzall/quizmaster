'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Character } from '@/components/cast';
import { useAccount, type SessionUser } from '@/lib/client/account';
import { useLook } from '@/lib/client/look';
import s from './auth.module.css';

export function AuthForm({ kind, title, lead }: { kind: 'login' | 'signup'; title: string; lead: string }) {
  const router = useRouter();
  const { signedIn } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const look = useLook();
  /** Login and signup link to each other without losing where the person came from. */
  const [search, setSearch] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
  useEffect(() => setSearch(window.location.search), []);
  /** Nobody looks while the password is being typed. */
  const [secret, setSecret] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(['name', 'email', 'password'].filter(k => form.has(k)).map(k => [k, String(form.get(k))]));
    try {
      const res = await fetch(kind === 'login' ? '/api/auth/login' : '/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { user?: SessionUser; error?: string };
      if (!res.ok || !data.user) throw new Error(data.error ?? 'Algo deu errado.');
      const merged = await signedIn(data.user);
      const back = new URLSearchParams(window.location.search).get('volta');
      // Only a path of this site, never "//other.site".
      const safe = back && /^\/[a-z0-9_/-]*$/i.test(back) && !back.startsWith('//') ? back : null;
      router.push(safe ?? (merged ? `/conta?importados=${merged}` : '/conta'));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
      setBusy(false);
    }
  }

  return (
    <div className={s.page}>
    <div className={s.who}>
      <Character id={look} size='100%' follow={!secret} state={error ? 'wrong' : secret ? 'asleep' : 'idle'} />
    </div>
    <form className={s.paper} onSubmit={submit}>
      <h1>{title}</h1>
      <p className={`muted ${s.lead}`}>{lead}</p>
      {error && (
        <p className='error' style={{ marginBottom: 16 }} role='alert'>
          {error}
        </p>
      )}
      {kind === 'signup' && (
        <div className='field'>
          <label htmlFor='name'>Seu nome</label>
          <input className='input' id='name' name='name' autoComplete='name' required minLength={2} maxLength={60} />
        </div>
      )}
      <div className='field'>
        <label htmlFor='email'>E-mail</label>
        <input className='input' id='email' name='email' type='email' autoComplete='email' required maxLength={160} />
      </div>
      <div className='field'>
        <label htmlFor='password'>Senha</label>
        <input
          className='input'
          id='password'
          name='password'
          type='password'
          autoComplete={kind === 'login' ? 'current-password' : 'new-password'}
          required
          minLength={kind === 'signup' ? 8 : 1}
          maxLength={200}
          onFocus={() => setSecret(true)}
          onBlur={() => setSecret(false)}
          aria-describedby={kind === 'signup' ? 'pw-hint' : undefined}
        />
        {kind === 'signup' && (
          <span className='hint' id='pw-hint'>
            Pelo menos 8 caracteres.
          </span>
        )}
      </div>
      <button className='btn wide' disabled={busy}>
        {busy ? 'Um momento' : kind === 'login' ? 'Entrar' : 'Criar conta'}
      </button>
      <p style={{ marginTop: 18 }}>
        {kind === 'login' ? (
          <>
            Ainda não tem conta? <Link href={`/cadastro${search}`}>Criar agora</Link>
          </>
        ) : (
          <>
            Já tem conta? <Link href={`/entrar${search}`}>Entrar</Link>
          </>
        )}
      </p>
    </form>
    </div>
  );
}
