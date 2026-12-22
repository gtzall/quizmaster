'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Choices } from '@/components/ui/Segmented';
import { LETTERS } from '@/lib/questions/types';
import { firstIssue, quizInputSchema, type QuizInput, type Visibility } from '@/lib/validation';
import s from './editor.module.css';

type Draft = { prompt: string; alternatives: string[]; correct: number; explanation: string };

const emptyQuestion = (): Draft => ({ prompt: '', alternatives: ['', '', '', ''], correct: 0, explanation: '' });

const VIS: { value: Visibility; label: string; hint: string }[] = [
  { value: 'private', label: 'Só eu', hint: 'Ninguém mais abre, nem com o link.' },
  { value: 'link', label: 'Quem tiver o link', hint: 'Não aparece na lista, mas abre pelo link.' },
  { value: 'public', label: 'Lista pública', hint: 'Abre pelo link e entra na lista depois que a moderação aprovar.' },
];

/** The draft of this tab wins over the shared one, so two tabs do not mix their quizzes. */
const readDraft = (key: string): (QuizInput & { from?: string }) | null => JSON.parse(sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? 'null');
const putDraft = (key: string, draft: string | null) => {
  for (const s of [sessionStorage, localStorage]) if (draft === null) s.removeItem(key);
  else s.setItem(key, draft);
};

export function QuizEditor({ id, initial }: { id?: string; initial?: QuizInput }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [visibility, setVisibility] = useState<Visibility>(initial?.visibility ?? 'private');
  const [questions, setQuestions] = useState<Draft[]>(
    initial?.questions.map(q => ({ ...q, explanation: q.explanation ?? '' })) ?? [emptyQuestion(), emptyQuestion(), emptyQuestion()]
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [back, setBack] = useState(false);
  const [out, setOut] = useState(false);
  const key = id ? `qm.rascunho.${id}` : 'qm.rascunho.v1';
  /** What the quiz was when it opened. A draft of an older version is not brought back over a newer one. */
  const [from] = useState(() => JSON.stringify(initial ?? null));

  // Writing a quiz takes a while: it is kept here until it is saved.
  const read = useRef(false);
  const first = useRef(JSON.stringify({ title, subject, description, visibility, questions }));
  useEffect(() => {
    if (!read.current) {
      read.current = true;
      try {
        const d = readDraft(key);
        if (!d || !Array.isArray(d.questions) || !d.questions.length || (id && d.from !== from)) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
        setBack(true);
        setTitle(d.title);
        setSubject(d.subject);
        setDescription(d.description);
        setVisibility(d.visibility);
        setQuestions(d.questions.map(q => ({ ...q, explanation: q.explanation ?? '' })));
      } catch {
        // An unreadable draft is no draft.
      }
      return;
    }
    try {
      const now = { title, subject, description, visibility, questions };
      if (JSON.stringify(now) === first.current) putDraft(key, null);
      else putDraft(key, JSON.stringify({ ...now, from }));
    } catch {
      // Storage blocked: the page itself still works.
    }
  }, [description, from, id, key, questions, subject, title, visibility]);

  const update = (i: number, patch: Partial<Draft>) => setQuestions(qs => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = quizInputSchema.safeParse({
      title,
      subject,
      description,
      visibility,
      questions: questions.map(q => ({ ...q, alternatives: q.alternatives.map(a => a.trim()).filter(Boolean) })),
    });
    if (!parsed.success) {
      setError(firstIssue(parsed.error));
      return;
    }
    setBusy(true);
    const res = await fetch(id ? `/api/quizzes/${id}` : '/api/quizzes', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    }).catch(() => null);
    const data = res ? ((await res.json()) as { quiz?: { id: string }; error?: string }) : null;
    if (!res?.ok || !data?.quiz) {
      setOut(res?.status === 401);
      setError(data?.error ?? 'Não deu para salvar. Confira a conexão.');
      setBusy(false);
      return;
    }
    try {
      putDraft(key, null);
    } catch {
      // Nothing was kept.
    }
    router.push(`/quizzes/${data.quiz.id}`);
    router.refresh();
  }

  return (
    <form className={s.form} onSubmit={submit}>
      {back && (
        <p className='note'>
          Trouxemos de volta o que você não tinha salvado.{' '}
          <button
            type='button'
            className='link'
            onClick={() => {
              putDraft(key, null);
              window.location.reload();
            }}
          >
            Descartar
          </button>
        </p>
      )}
      <section className='card'>
      <div className='field'>
        <label htmlFor='title'>Título</label>
        <input className='input' id='title' value={title} onChange={e => setTitle(e.target.value)} required minLength={3} maxLength={90} />
      </div>
      <div className='field'>
        <label htmlFor='subject'>Matéria</label>
        <input className='input' id='subject' value={subject} onChange={e => setSubject(e.target.value)} required minLength={2} maxLength={40} placeholder='Ex.: Biologia' />
      </div>
      <div className='field'>
        <label htmlFor='description'>Descrição (opcional)</label>
        <textarea className='input' id='description' value={description} onChange={e => setDescription(e.target.value)} maxLength={300} />
      </div>
      <Choices name='visibility' legend='Quem pode abrir' options={VIS.map(v => ({ value: v.value, label: v.label }))} value={visibility} onChange={setVisibility} />
      <p className='hint' style={{ marginTop: 10 }}>
        {VIS.find(v => v.value === visibility)!.hint}
      </p>
      </section>

      {questions.map((q, i) => (
        <fieldset key={i} className='card' aria-label={`Questão ${i + 1}`}>
          <div className={s.qhead}>
            <h2>Questão {i + 1}</h2>
            {questions.length > 3 && (
              <button type='button' className='btn danger small' onClick={() => setQuestions(qs => qs.filter((_, j) => j !== i))}>
                Remover questão
              </button>
            )}
          </div>
          <div className='field'>
            <label htmlFor={`p${i}`}>Enunciado</label>
            <textarea className='input' id={`p${i}`} value={q.prompt} onChange={e => update(i, { prompt: e.target.value })} maxLength={600} required />
          </div>
          <p className='label' style={{ marginBottom: 8 }}>Alternativas (marque a certa)</p>
          {q.alternatives.map((a, j) => (
            <div key={j} className={s.alt}>
              <input type='radio' name={`c${i}`} checked={q.correct === j} onChange={() => update(i, { correct: j })} aria-label={`Alternativa ${LETTERS[j]} é a certa`} />
              <input
                className='input'
                value={a}
                aria-label={`Alternativa ${LETTERS[j]}`}
                placeholder={`Alternativa ${LETTERS[j]}`}
                maxLength={200}
                onChange={e => update(i, { alternatives: q.alternatives.map((x, k) => (k === j ? e.target.value : x)) })}
              />
              {q.alternatives.length > 2 ? (
                <button
                  type='button'
                  className={s.minus}
                  aria-label={`Tirar a alternativa ${LETTERS[j]}`}
                  onClick={() => update(i, { alternatives: q.alternatives.filter((_, k) => k !== j), correct: q.correct === j ? 0 : q.correct > j ? q.correct - 1 : q.correct })}
                >
                  Tirar
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          {q.alternatives.length < 5 && (
            <button type='button' className='btn soft small' onClick={() => update(i, { alternatives: [...q.alternatives, ''] })}>
              Adicionar alternativa
            </button>
          )}
          <div className='field' style={{ margin: '18px 0 0' }}>
            <label htmlFor={`e${i}`}>Explicação da resposta (opcional)</label>
            <textarea className='input' id={`e${i}`} value={q.explanation} onChange={e => update(i, { explanation: e.target.value })} maxLength={600} />
          </div>
        </fieldset>
      ))}

      <div className={s.footer}>
        {questions.length < 40 && (
          <button type='button' className='btn soft' onClick={() => setQuestions(qs => [...qs, emptyQuestion()])}>
            Adicionar questão
          </button>
        )}
        <button className='btn' disabled={busy}>
          {busy ? 'Salvando' : 'Salvar quiz'}
        </button>
        {error && (
          <p className='error' role='alert'>
            {error}{' '}
            {out && (
              <Link href={`/entrar?volta=${id ? `/quizzes/${id}/editar` : '/quizzes/novo'}`}>Entrar e voltar para cá, sem perder nada</Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
