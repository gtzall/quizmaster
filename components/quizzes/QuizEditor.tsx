'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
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
      setError(data?.error ?? 'Não deu para salvar. Confira a conexão.');
      setBusy(false);
      return;
    }
    router.push(`/quizzes/${data.quiz.id}`);
    router.refresh();
  }

  return (
    <form className='sheet' onSubmit={submit}>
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
        <textarea className='textarea' id='description' value={description} onChange={e => setDescription(e.target.value)} maxLength={300} />
      </div>
      <fieldset className={s.vis} style={{ border: 0, padding: 0 }}>
        <legend style={{ fontWeight: 700, marginBottom: 8 }}>Quem pode abrir</legend>
        {VIS.map(v => (
          <label key={v.value}>
            <input type='radio' name='visibility' checked={visibility === v.value} onChange={() => setVisibility(v.value)} />
            <span>
              <strong>{v.label}.</strong> <span className='muted'>{v.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {questions.map((q, i) => (
        <fieldset key={i} className={s.question} style={{ border: 0, borderTop: '2px solid var(--graphite)', paddingInline: 0 }}>
          <div className={s.qhead}>
            <h3>Questão {i + 1}</h3>
            {questions.length > 3 && (
              <button type='button' className='btn btn-danger btn-small' onClick={() => setQuestions(qs => qs.filter((_, j) => j !== i))}>
                Remover questão
              </button>
            )}
          </div>
          <div className='field'>
            <label htmlFor={`p${i}`}>Enunciado</label>
            <textarea className='textarea' id={`p${i}`} value={q.prompt} onChange={e => update(i, { prompt: e.target.value })} maxLength={600} required />
          </div>
          <p style={{ fontWeight: 700, margin: '0 0 8px' }}>Alternativas (marque a certa)</p>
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
                  className='link-btn'
                  onClick={() => update(i, { alternatives: q.alternatives.filter((_, k) => k !== j), correct: q.correct === j ? 0 : q.correct > j ? q.correct - 1 : q.correct })}
                >
                  tirar
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          {q.alternatives.length < 5 && (
            <button type='button' className='link-btn' onClick={() => update(i, { alternatives: [...q.alternatives, ''] })}>
              Adicionar alternativa
            </button>
          )}
          <div className='field' style={{ marginTop: 14 }}>
            <label htmlFor={`e${i}`}>Explicação da resposta (opcional)</label>
            <textarea className='textarea' id={`e${i}`} value={q.explanation} onChange={e => update(i, { explanation: e.target.value })} maxLength={600} />
          </div>
        </fieldset>
      ))}

      <div className={s.footer}>
        {questions.length < 40 && (
          <button type='button' className='btn btn-ghost' onClick={() => setQuestions(qs => [...qs, emptyQuestion()])}>
            Adicionar questão
          </button>
        )}
        <button className='btn btn-pen' disabled={busy}>
          {busy ? 'Salvando' : 'Salvar quiz'}
        </button>
        {error && (
          <p className='form-error' role='alert' style={{ margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
