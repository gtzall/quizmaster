'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { useAccount, type SessionUser } from '@/lib/client/account';

/** Login and signup link to each other without losing where the person came from. */
function keepBack(e: MouseEvent<HTMLAnchorElement>) {
  if (window.location.search) e.currentTarget.search = window.location.search;
}

export function AuthForm({ kind }: { kind: 'login' | 'signup' }) {
  const router = useRouter();
  const { signedIn } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      const safe = back && /^\/[a-z0-9/-]*$/i.test(back) && !back.startsWith('//') ? back : null;
      router.push(safe ?? (merged ? `/conta?importados=${merged}` : '/conta'));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
      setBusy(false);
    }
  }

  return (
    <form className='sheet' style={{ maxWidth: 520 }} onSubmit={submit} noValidate={false}>
      {error && (
        <p className='form-error' role='alert'>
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
          aria-describedby={kind === 'signup' ? 'pw-hint' : undefined}
        />
        {kind === 'signup' && (
          <span className='hint' id='pw-hint'>
            Pelo menos 8 caracteres.
          </span>
        )}
      </div>
      <button className='btn' disabled={busy} style={{ width: '100%' }}>
        {busy ? 'Um momento' : kind === 'login' ? 'Entrar' : 'Criar conta'}
      </button>
      <p style={{ marginTop: 18 }}>
        {kind === 'login' ? (
          <>
            Ainda não tem conta? <Link href='/cadastro' onClick={keepBack}>Criar agora</Link>
          </>
        ) : (
          <>
            Já tem conta? <Link href='/entrar' onClick={keepBack}>Entrar</Link>
          </>
        )}
      </p>
      <p className='muted' style={{ fontSize: 14, marginBottom: 0 }}>
        O que você já respondeu sem conta neste navegador entra no seu histórico.
      </p>
    </form>
  );
}
