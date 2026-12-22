'use client';

import { useState, type FormEvent } from 'react';
import { CAST, Character, type CastId } from '@/components/cast';
import { api, messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import { getLook, setLook } from '@/lib/client/look';
import { NICK_MAX, suggestNick } from '@/lib/game/nickname';
import type { OwnView } from '@/lib/server/players';
import s from './ranking.module.css';

/** The eight of the class as a radio group. */
export function CastPicker({ value, onChange, legend = 'Quem é você?' }: { value: CastId; onChange: (id: CastId) => void; legend?: string }) {
  return (
    <fieldset className={s.pick}>
      <legend>{legend}</legend>
      {CAST.map(c => (
        <label key={c.id} data-on={value === c.id} style={paint(c.id)}>
          <input type='radio' name='personagem' checked={value === c.id} onChange={() => onChange(c.id)} />
          <Character id={c.id} state={value === c.id ? 'right' : 'idle'} size='88%' />
          <span className='sr-only'>{c.name}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Nickname, character and whether the public ranking shows you. `inClass` drops the public choice. */
export function ProfileForm({ me, onSaved, inClass = false, action = 'Salvar' }: { me: OwnView; onSaved: (me: OwnView) => void; inClass?: boolean; action?: string }) {
  const [nick, setNick] = useState(me.nick ?? '');
  const [look, pick] = useState<CastId>(() => (me.nick ? me.look : getLook()));
  const [open, setOpen] = useState(me.nick ? me.open : true);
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
    <form onSubmit={submit}>
      <CastPicker value={look} onChange={pick} />
      <div className='field'>
        <label htmlFor='nick'>Apelido</label>
        <div className={s.nick}>
          <input className='input' id='nick' value={nick} onChange={e => setNick(e.target.value)} maxLength={NICK_MAX} required autoComplete='off' spellCheck={false} aria-describedby='nick-hint' aria-invalid={!!error} />
          <button type='button' className='btn soft' onClick={() => setNick(suggestNick())}>
            Sortear
          </button>
        </div>
        <span className='hint' id='nick-hint'>
          É só isso que os outros veem. Não use nome completo, telefone nem o nome da escola.
        </span>
      </div>
      {!inClass && (
        <label className={s.switch}>
          <input type='checkbox' role='switch' checked={open} onChange={e => setOpen(e.target.checked)} />
          <i aria-hidden='true' />
          <span>Aparecer no ranking público. Dá para sair a qualquer hora.</span>
        </label>
      )}
      {error && (
        <p className='error' role='alert' style={{ marginBottom: 14 }}>
          {error}
        </p>
      )}
      <button className='btn wide' disabled={busy}>
        {action}
      </button>
    </form>
  );
}
