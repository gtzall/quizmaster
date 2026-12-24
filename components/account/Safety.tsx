'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { api, messageOf } from '@/lib/client/api';
import s from './account.module.css';
import { Codes } from './Codes';

/** Asks for the password again before `run`. */
function Again({ action, danger = false, run }: { action: string; danger?: boolean; run: (password: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await run(String(new FormData(e.currentTarget).get('password')));
    } catch (err) {
      setProblem(messageOf(err));
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} style={{ marginTop: 20 }}>
      <div className='field'>
        <label htmlFor='again'>Sua senha</label>
        <input className='input' id='again' name='password' type='password' autoComplete='current-password' required maxLength={200} />
      </div>
      {problem && (
        <p className='error' role='alert' style={{ marginBottom: 14 }}>
          {problem}
        </p>
      )}
      <button className={`btn wide ${danger ? 'danger' : ''}`} disabled={busy}>
        {busy ? 'Um momento' : action}
      </button>
    </form>
  );
}

/** The account itself: where things are, the way back in, a copy of the data and the way out for good. */
export function Safety({ email, onOut }: { email: string; onOut: () => Promise<void> }) {
  const [sheet, setSheet] = useState<'codes' | 'erase' | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const close = () => {
    setSheet(null);
    setCodes(null);
  };

  async function erase(password: string) {
    await api('/api/auth/conta', { method: 'DELETE', body: { password } });
    // Rounds, history and the notebook of this account that this browser still holds.
    for (const store of [localStorage, sessionStorage]) for (const k of Object.keys(store)) if (k.startsWith('qm.')) store.removeItem(k);
    window.location.replace('/conta?apagada=1');
  }

  return (
    <section className={`card ${s.wide}`} aria-labelledby='mais'>
      <h2 id='mais'>Sua conta</h2>
      <p className='muted'>{email}</p>
      <ul className={s.rows}>
        <li>
          <Link href='/turmas'>
            Turmas<small>Um ranking só de vocês</small>
          </Link>
        </li>
        <li>
          <Link href='/meus-quizzes'>
            Meus quizzes<small>Editar, compartilhar ou apagar</small>
          </Link>
        </li>
        <li>
          <button onClick={() => setSheet('codes')}>
            Códigos de recuperação<small>Para entrar se esquecer a senha</small>
          </button>
        </li>
        <li>
          <a href='/api/auth/conta' download>
            Baixar meus dados<small>Tudo o que guardamos, num arquivo</small>
          </a>
        </li>
      </ul>
      <div className={s.exits}>
        <button className='btn soft' onClick={() => void onOut()}>
          Sair da conta
        </button>
        <button className='link' onClick={() => setSheet('erase')}>
          Apagar a conta
        </button>
      </div>

      <Sheet open={sheet !== null} onClose={close} label={sheet === 'erase' ? 'Apagar a conta' : 'Códigos de recuperação'}>
        {sheet === 'codes' && (
          <>
            <h2 style={{ fontSize: 28 }}>{codes ? 'Guarde estes códigos.' : 'Códigos novos'}</h2>
            <p className='muted' style={{ marginTop: 8 }}>
              {codes ? 'Cada um serve uma vez, e eles só aparecem agora.' : 'O site não manda e-mail: um código é o jeito de entrar sem a senha. Os que você tinha param de funcionar.'}
            </p>
            {codes ? (
              <>
                <Codes codes={codes} />
                <button className='btn wide' style={{ marginTop: 14 }} onClick={close}>
                  Já guardei
                </button>
              </>
            ) : (
              <Again action='Gerar seis códigos' run={async password => setCodes((await api<{ codes: string[] }>('/api/auth/codigos', { body: { password } })).codes)} />
            )}
          </>
        )}
        {sheet === 'erase' && (
          <>
            <h2 style={{ fontSize: 28 }}>Apagar a conta de vez?</h2>
            <p className='muted' style={{ marginTop: 8 }}>
              Somem o histórico, as redações, os pontos, as conquistas, o apelido e os seus quizzes. Você sai do ranking e das turmas, e as turmas que você criou acabam para todo mundo. Não dá para desfazer.
            </p>
            <Again action='Apagar para sempre' danger run={erase} />
            <button className='btn soft wide' style={{ marginTop: 10 }} onClick={close}>
              Ficar com a conta
            </button>
          </>
        )}
      </Sheet>
    </section>
  );
}
