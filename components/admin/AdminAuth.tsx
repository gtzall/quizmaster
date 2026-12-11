'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

/** "Criar administrador" while no admin exists, otherwise the admin login. */
export function AdminAuth({ mode }: { mode: 'setup' | 'login' }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch(mode === 'setup' ? '/api/admin/setup' : '/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: String(form.get('username')), password: String(form.get('password')) }),
    }).catch(() => null);
    if (!res?.ok) {
      const data = res ? ((await res.json()) as { error?: string }) : null;
      setError(data?.error ?? 'Sem conexão.');
      setBusy(false);
      return;
    }
    router.refresh();
  }

  return (
    <form className='sheet' style={{ maxWidth: 520 }} onSubmit={submit}>
      {mode === 'setup' && (
        <p>
          Ainda não existe administrador. Crie o único acesso de moderação agora; depois disso esta tela some para sempre.
        </p>
      )}
      {error && (
        <p className='form-error' role='alert'>
          {error}
        </p>
      )}
      <div className='field'>
        <label htmlFor='username'>Usuário</label>
        <input className='input' id='username' name='username' autoComplete='username' required pattern='[a-zA-Z0-9._\-]{3,32}' />
        {mode === 'setup' && <span className='hint'>De 3 a 32 letras, números, ponto, hífen ou sublinhado.</span>}
      </div>
      <div className='field'>
        <label htmlFor='password'>Senha</label>
        <input
          className='input'
          id='password'
          name='password'
          type='password'
          autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
          required
          minLength={mode === 'setup' ? 12 : 1}
        />
        {mode === 'setup' && <span className='hint'>Pelo menos 12 caracteres.</span>}
      </div>
      <button className='btn btn-pen' disabled={busy}>
        {mode === 'setup' ? 'Criar administrador' : 'Entrar como administrador'}
      </button>
    </form>
  );
}
