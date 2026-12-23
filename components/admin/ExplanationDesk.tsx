'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { Reading as QuestionText } from '@/components/quiz/QuestionView';
import { api, messageOf } from '@/lib/client/api';
import type { Question } from '@/lib/questions/types';
import type { ExplanationAction, Reading } from '@/lib/server/explanations';
import s from './desk.module.css';

const stateOf = (r: Reading) => (r.hidden ? 'hidden' : r.read ? 'read' : 'new');
const SAY = { hidden: 'escondida', read: 'lida', new: 'por ler' };

/** One explanation at a time, beside its question. "Já li" moves on to the next one left. */
export function ExplanationDesk({ questions, start }: { questions: Question[]; start: Reading[] }) {
  const [list, setList] = useState(start);
  const [at, setAt] = useState(() => Math.max(0, start.findIndex(r => stateOf(r) === 'new')));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const q = questions[at];
  const r = list[at];
  const left = list.filter(x => stateOf(x) === 'new').length;
  const rights = q.alternatives[q.correct];

  const go = (to: number) => {
    setAt(to);
    setEditing(false);
    setProblem(null);
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: 'start' });
  };

  async function change(change: ExplanationAction) {
    setBusy(true);
    setProblem(null);
    try {
      const { reading } = await api<{ reading: Reading }>('/api/admin/explicacoes', { body: { id: r.id, change } });
      const next = list.map(x => (x.id === reading.id ? reading : x));
      setList(next);
      setEditing(false);
      if (change.action === 'read') {
        const after = next.findIndex((x, i) => i > at && stateOf(x) === 'new');
        const to = after >= 0 ? after : next.findIndex(x => stateOf(x) === 'new');
        if (to >= 0) go(to);
      }
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void change({
      action: 'edit',
      passos: String(form.get('passos')).split('\n').map(x => x.trim()).filter(Boolean),
      erradas: Object.fromEntries(Object.keys(r.erradas).map(l => [l, String(form.get(l))])),
    });
  }

  return (
    <div className={s.desk}>
      <section className={s.progress} aria-label='Quanto falta'>
        <h2 role='status'>{left === 0 ? 'Você leu todas.' : left === 1 ? 'Falta 1 para ler' : `Faltam ${left} para ler`}</h2>
        <Link href='/admin'>Voltar para a moderação</Link>
        <ol>
          {list.map((x, i) => (
            <li key={x.id}>
              <button type='button' data-is={stateOf(x)} aria-current={i === at ? 'true' : undefined} aria-label={`Explicação ${i + 1}, ${SAY[stateOf(x)]}`} onClick={() => go(i)}>
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <article className={`card ${s.paper}`} ref={top} tabIndex={-1} aria-labelledby={`q-${q.id}`}>
        <p className={s.tags}>
          <span className='tag'>
            {at + 1} de {list.length}, {SAY[stateOf(r)]}
          </span>
          {r.own && <span className='tag'>texto seu</span>}
        </p>
        <QuestionText question={q} index={at} />
        <p className={s.right}>
          <strong>{rights.letter}.</strong> {rights.text} <span className='tag'>gabarito oficial</span>
        </p>
        {r.conferir && <p className={`note ${s.check}`}>{r.conferir}</p>}

        {editing ? (
          <form className={s.edit} onSubmit={save}>
            <div className='field'>
              <label htmlFor='passos'>Passos até a certa, um por linha</label>
              <textarea className='input' id='passos' name='passos' rows={8} defaultValue={r.passos.join('\n')} required />
            </div>
            {Object.entries(r.erradas).map(([l, why]) => (
              <div className='field' key={l}>
                <label htmlFor={`e-${l}`}>
                  Por que não é a {l}: {q.alternatives.find(a => a.letter === l)?.text}
                </label>
                <textarea className='input' id={`e-${l}`} name={l} rows={3} defaultValue={why} minLength={10} maxLength={500} required />
              </div>
            ))}
            <div className='row'>
              <button className='btn' disabled={busy}>
                {busy ? 'Salvando' : 'Salvar'}
              </button>
              <button type='button' className='btn soft' onClick={() => setEditing(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className={s.text}>
              {r.passos.map(p => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <ul className={s.wrong}>
              {Object.entries(r.erradas).map(([l, why]) => (
                <li key={l}>
                  <small>
                    {l}. {q.alternatives.find(a => a.letter === l)?.text}
                  </small>
                  {why}
                </li>
              ))}
            </ul>
            <div className={s.minor}>
              <button type='button' className='btn soft small' disabled={busy} onClick={() => setEditing(true)}>
                Editar
              </button>
              <button type='button' className='btn soft small' disabled={busy} onClick={() => void change({ action: r.hidden ? 'show' : 'hide' })}>
                {r.hidden ? 'Parar de esconder' : 'Esconder dos alunos'}
              </button>
              {r.read && (
                <button type='button' className='btn soft small' disabled={busy} onClick={() => void change({ action: 'unread' })}>
                  Marcar como não lida
                </button>
              )}
              {r.own && (
                <button type='button' className='btn soft small' disabled={busy} onClick={() => void change({ action: 'restore' })}>
                  Voltar ao texto original
                </button>
              )}
            </div>
          </>
        )}
      </article>

      {!editing && (
        <div className={s.bar}>
          {problem && (
            <p className='error' role='alert'>
              {problem}
            </p>
          )}
          <button type='button' className='btn soft' disabled={at === 0} onClick={() => go(at - 1)}>
            Anterior
          </button>
          {r.read || r.hidden ? (
            <button type='button' className='btn' disabled={at === list.length - 1} onClick={() => go(at + 1)}>
              Próxima
            </button>
          ) : (
            <button type='button' className='btn' disabled={busy} onClick={() => void change({ action: 'read', seen: { passos: r.passos, erradas: r.erradas } })}>
              Já li, está certa
            </button>
          )}
        </div>
      )}
      {editing && problem && (
        <p className='error' role='alert'>
          {problem}
        </p>
      )}
    </div>
  );
}
