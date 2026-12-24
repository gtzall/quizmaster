'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { Reading as QuestionText } from '@/components/quiz/QuestionView';
import { useFocusMode } from '@/components/site/Shell';
import { api, messageOf } from '@/lib/client/api';
import type { Question } from '@/lib/questions/types';
import type { ExplanationAction, Reading } from '@/lib/server/explanations';
import s from './desk.module.css';

const stateOf = (r: Reading) => (r.hidden ? 'hidden' : r.read ? 'read' : 'new');
const SAY = { hidden: 'escondida', read: 'lida', new: 'por ler' };

/** Longer than this, the text of the question waits closed: on a phone it would push the explanation off the screen. */
const LONG = 420;

/** One explanation at a time, with its question. One tap approves it and brings the next one left. */
export function ExplanationDesk({ questions, start }: { questions: Question[]; start: Reading[] }) {
  // On a phone the places of the site would take the room of the text.
  useFocusMode(true);
  const [list, setList] = useState(start);
  const [at, setAt] = useState(() => Math.max(0, start.findIndex(r => stateOf(r) === 'new')));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [approved, setApproved] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const q = questions[at];
  const r = list[at];
  const left = list.filter(x => stateOf(x) === 'new').length;

  const go = (to: number) => {
    setAt(to);
    setEditing(false);
    setProblem(null);
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: 'start' });
  };

  /** The next one waiting, going round to the start. */
  const nextLeft = (of: Reading[]) => {
    const after = of.findIndex((x, i) => i > at && stateOf(x) === 'new');
    return after >= 0 ? after : of.findIndex((x, i) => i !== at && stateOf(x) === 'new');
  };
  const skipTo = nextLeft(list);

  async function undo() {
    const i = approved!;
    setBusy(true);
    try {
      const { reading } = await api<{ reading: Reading }>('/api/admin/explicacoes', { body: { id: list[i].id, change: { action: 'unread' } } });
      setList(l => l.map(x => (x.id === reading.id ? reading : x)));
      setApproved(null);
      go(i);
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  async function change(change: ExplanationAction) {
    setBusy(true);
    setProblem(null);
    try {
      const { reading } = await api<{ reading: Reading }>('/api/admin/explicacoes', { body: { id: r.id, change } });
      const next = list.map(x => (x.id === reading.id ? reading : x));
      setList(next);
      setEditing(false);
      setApproved(change.action === 'read' ? at : null);
      if (change.action === 'read') {
        const to = nextLeft(next);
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
        <i className={s.done} style={{ '--v': (list.length - left) / list.length } as React.CSSProperties} aria-hidden='true' />
        <details>
          <summary>Ver a lista toda</summary>
        <ol>
          {list.map((x, i) => (
            <li key={x.id}>
              <button type='button' data-is={stateOf(x)} aria-current={i === at ? 'true' : undefined} aria-label={`Explicação ${i + 1}, ${SAY[stateOf(x)]}`} onClick={() => go(i)}>
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
        </details>
      </section>

      <article className={`card ${s.paper}`} ref={top} tabIndex={-1} aria-labelledby={`q-${q.id}`}>
        <p className={s.tags}>
          <span className='tag'>
            {at + 1} de {list.length}, {SAY[stateOf(r)]}
          </span>
          {r.own && <span className='tag'>texto seu</span>}
        </p>
        {q.context.length > LONG ? (
          <>
            <details className={s.whole}>
              <summary>Ler o texto da questão</summary>
              <QuestionText question={q} index={at} />
            </details>
            <p className={s.asked}>{q.prompt}</p>
          </>
        ) : (
          <QuestionText question={q} index={at} />
        )}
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
            <ul className={s.wrong}>
              {q.alternatives.map((a, i) => (
                <li key={a.letter} data-right={i === q.correct}>
                  <i aria-hidden='true'>{a.letter}</i>
                  <div>
                    <strong>
                      <span className='sr-only'>{a.letter}: </span>
                      {a.text}
                      {a.image && (
                        // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                        <img src={a.image} alt={`Imagem da alternativa ${a.letter}`} loading='lazy' />
                      )}
                    </strong>
                    {i === q.correct ? <p>É a certa, pelo gabarito oficial.</p> : <p>{r.erradas[a.letter]}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <h3 className={s.steps}>Passos até a certa</h3>
            <div className={s.text}>
              {r.passos.map(p => (
                <p key={p}>{p}</p>
              ))}
            </div>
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
              {r.kept && !r.own && (
                <button type='button' className='btn soft small' disabled={busy} onClick={() => void change({ action: 'mine' })}>
                  Voltar ao meu texto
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
          <p className={s.count} role='status'>
            {approved !== null ? (
              <>
                Aprovada.{' '}
                <button type='button' className='link' disabled={busy} onClick={() => void undo()}>
                  Desfazer
                </button>
              </>
            ) : (
              SAY[stateOf(r)][0].toUpperCase() + SAY[stateOf(r)].slice(1)
            )}
            <b>{left === 0 ? 'Todas lidas' : left === 1 ? 'Falta 1' : `Faltam ${left}`}</b>
          </p>
          {skipTo >= 0 && stateOf(r) === 'new' && (
            <button type='button' className='btn soft' disabled={busy} onClick={() => (setApproved(null), go(skipTo))}>
              Pular
            </button>
          )}
          {r.read || r.hidden ? (
            <button type='button' className='btn' disabled={skipTo < 0} onClick={() => go(skipTo)}>
              {skipTo < 0 ? 'Não falta nenhuma' : 'Ir para a próxima por ler'}
            </button>
          ) : (
            <button type='button' className='btn' disabled={busy} onClick={() => void change({ action: 'read', seen: { passos: r.passos, erradas: r.erradas } })}>
              {busy ? 'Guardando' : 'Está certa, aprovar'}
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
