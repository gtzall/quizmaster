'use client';

import { useState, type FormEvent } from 'react';
import { CAST, Character, type CastId } from '@/components/cast';
import { api, messageOf } from '@/lib/client/api';
import { setLook } from '@/lib/client/look';
import { NICK_MAX, suggestNick } from '@/lib/game/nickname';
import type { OwnView } from '@/lib/server/players';
import s from './ranking.module.css';

/** Nickname, character and whether the public ranking shows you. `inClass` drops the public choice. */
export function ProfileForm({ me, onSaved, inClass = false, action = 'Salvar' }: { me: OwnView; onSaved: (me: OwnView) => void; inClass?: boolean; action?: string }) {
  const [nick, setNick] = useState(me.nick ?? '');
  const [look, pick] = useState<CastId>(me.look);
  const [open, setOpen] = useState(me.open);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = await api<{ me: OwnView }>('/api/perfil', { method: 'PUT', body: { nick, look, ...(inClass ? {} : { open }) } });
      setLook(look);
      onSaved(saved.me);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.form} onSubmit={submit}>
      <fieldset className={s.cast}>
        <legend>Quem vai no seu lugar?</legend>
        {CAST.map(c => (
          <label key={c.id} data-on={look === c.id}>
            <input type='radio' name='look' checked={look === c.id} onChange={() => pick(c.id)} />
            <Character id={c.id} state={look === c.id ? 'right' : 'idle'} look={look === c.id ? 'center' : 'left'} size={84} />
            <span>{c.name}</span>
          </label>
        ))}
      </fieldset>
      <div className='field'>
        <label htmlFor='nick'>Apelido</label>
        <div className={s.nick}>
          <input className='input' id='nick' value={nick} onChange={e => setNick(e.target.value)} maxLength={NICK_MAX} required autoComplete='off' spellCheck={false} aria-describedby='nick-hint' />
          <button type='button' className='btn btn-ghost btn-small' onClick={() => setNick(suggestNick())}>
            Sortear um
          </button>
        </div>
        <span className='hint' id='nick-hint'>
          É só isso que os outros veem. Não use nome completo, telefone nem o nome da escola.
        </span>
      </div>
      {!inClass && (
        <label className={`chip ${s.open}`}>
          <input type='checkbox' checked={open} onChange={e => setOpen(e.target.checked)} />
          <span className={s.box} data-on={open} aria-hidden='true'>
            <svg viewBox='0 0 24 24'>
              <path pathLength={1} d='M3 12 9 19 22 3' />
            </svg>
          </span>
          <span className='chip-text'>Quero aparecer no ranking público. Dá para sair a qualquer hora.</span>
        </label>
      )}
      {error && (
        <p className='form-error' role='alert'>
          {error}
        </p>
      )}
      <button className='btn' disabled={busy}>
        {action}
      </button>
    </form>
  );
}
