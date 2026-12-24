'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Choices } from '@/components/ui/Segmented';
import { LETTERS } from '@/lib/questions/types';
import { bringUp } from '@/lib/client/motion';
import { firstIssue, quizInputSchema, quizQuestionSchema, type QuizInput, type Visibility } from '@/lib/validation';
import s from './editor.module.css';

type Draft = { prompt: string; alternatives: string[]; correct: number; explanation: string };

const emptyQuestion = (): Draft => ({ prompt: '', alternatives: ['', '', '', ''], correct: -1, explanation: '' });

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
  /** Where the error is: `title` for that field, `p0` for a question's text, `a0` for its options, null for the foot of the page. */
  const [spot, setSpot] = useState<string | null>(null);
  const [gone, setGone] = useState<{ at: number; q: Draft } | { at: number; j: number; text: string; correct: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [back, setBack] = useState<'here' | QuizInput | null>(null);
  const [out, setOut] = useState(false);
  const key = id ? `qm.rascunho.${id}` : 'qm.rascunho.v1';
  /** What the quiz was when it opened. A draft of an older version is not brought back over a newer one. */
  const [from] = useState(() => JSON.stringify(initial ?? null));

  const fill = (d: QuizInput) => {
    setTitle(d.title);
    setSubject(d.subject);
    setDescription(d.description);
    setVisibility(d.visibility);
    setQuestions(d.questions.map(q => ({ ...q, explanation: q.explanation ?? '' })));
  };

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
        setBack('here');
        fill(d);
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

  const update = (i: number, patch: Partial<Draft>) => {
    if (spot?.slice(1) === String(i)) {
      setError(null);
      setSpot(null);
    }
    setQuestions(qs => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  };

  const ready = questions.map(q => quizQuestionSchema.safeParse(q).success);

  /** The message under the field it talks about, so it is on screen when the field gets the focus. */
  const beside = (id: string) =>
    error &&
    spot === id && (
      <p className='error' id={`erro-${id}`} role='alert' ref={bringUp}>
        {error}
      </p>
    );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSpot(null);
    const parsed = quizInputSchema.safeParse({ title, subject, description, visibility, questions });
    if (!parsed.success) {
      setError(firstIssue(parsed.error));
      const [part, i, field] = parsed.error.issues[0].path;
      let place = String(part);
      if (place === 'title' || place === 'subject' || place === 'description') setSpot(place);
      if (part === 'questions' && typeof i === 'number') {
        setSpot(`${field === 'prompt' ? 'p' : 'a'}${i}`);
        const { alternatives, correct } = questions[i];
        const blank = alternatives.findIndex(a => !a.trim());
        place = field === 'prompt' ? `p${i}` : field === 'explanation' ? `e${i}` : field === 'correct' ? (correct < 0 ? `c${i}-0` : `a${i}-${correct}`) : `a${i}-${Math.max(0, blank)}`;
      }
      document.getElementById(place)?.focus();
      return;
    }
    setBusy(true);
    const res = await fetch(id ? `/api/quizzes/${id}` : '/api/quizzes', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    }).catch(() => null);
    const data = res ? ((await res.json().catch(() => null)) as { quiz?: { id: string }; error?: string }) : null;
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
    <form className={s.form} onSubmit={submit} noValidate>
      {back && (
        <p className='note' role='status'>
          {back === 'here' ? 'Trouxemos de volta o que você não tinha salvado.' : 'Rascunho descartado.'}{' '}
          <button
            type='button'
            className='link'
            onClick={() => {
              const mine = back === 'here';
              fill(mine ? (JSON.parse(first.current) as QuizInput) : back);
              setBack(mine ? { title, subject, description, visibility, questions } : 'here');
              setGone(null);
            }}
          >
            {back === 'here' ? 'Descartar' : 'Desfazer'}
          </button>
        </p>
      )}
      <section className='card'>
      <div className='field'>
        <label htmlFor='title'>Título</label>
        <input className='input' id='title' value={title} onChange={e => setTitle(e.target.value)} required minLength={3} maxLength={90} aria-describedby={spot === 'title' ? 'erro-title' : undefined} />
        {beside('title')}
      </div>
      <div className='field'>
        <label htmlFor='subject'>Matéria</label>
        <input className='input' id='subject' value={subject} onChange={e => setSubject(e.target.value)} required minLength={2} maxLength={40} placeholder='Ex.: Biologia' aria-describedby={spot === 'subject' ? 'erro-subject' : undefined} />
        {beside('subject')}
      </div>
      <div className='field'>
        <label htmlFor='description'>Descrição (opcional)</label>
        <textarea className='input' id='description' value={description} onChange={e => setDescription(e.target.value)} maxLength={300} aria-describedby={spot === 'description' ? 'erro-description' : undefined} />
        {beside('description')}
      </div>
      <Choices name='visibility' legend='Quem pode abrir' options={VIS.map(v => ({ value: v.value, label: v.label }))} value={visibility} onChange={setVisibility} />
      <p className='hint' style={{ marginTop: 10 }}>
        {VIS.find(v => v.value === visibility)!.hint}
      </p>
      </section>

      {questions.map((q, i) => (
        <fieldset key={i} className='card' aria-label={`Questão ${i + 1}`}>
          <div className={s.qhead}>
            <h2>
              Questão {i + 1} {ready[i] && <span className={s.ready}>pronta</span>}
            </h2>
            {questions.length > 3 && (
              <button
                type='button'
                className='btn soft small'
                onClick={() => {
                  setGone({ q, at: i });
                  setSpot(null);
                  setQuestions(qs => qs.filter((_, j) => j !== i));
                }}
              >
                Remover
              </button>
            )}
          </div>
          <div className='field'>
            <label htmlFor={`p${i}`}>Enunciado</label>
            <textarea className='input' id={`p${i}`} value={q.prompt} onChange={e => update(i, { prompt: e.target.value })} maxLength={600} required aria-describedby={spot === `p${i}` ? `erro-p${i}` : undefined} />
            {error && spot === `p${i}` && (
              <p className='error' id={`erro-p${i}`} role='alert' ref={bringUp}>
                {error}
              </p>
            )}
          </div>
          <p className='label' style={{ marginBottom: 8 }}>
            Alternativas <span className='hint'>Toque na letra da certa. As vazias ficam de fora.</span>
          </p>
          {q.alternatives.map((a, j) => (
            <div key={j} className={s.alt} data-right={q.correct === j}>
              <label className={s.letter}>
                <input type='radio' id={`c${i}-${j}`} name={`c${i}`} checked={q.correct === j} onChange={() => update(i, { correct: j })} aria-label={`Alternativa ${LETTERS[j]} é a certa`} />
                <i aria-hidden='true'>{LETTERS[j]}</i>
              </label>
              <input
                className='input'
                id={`a${i}-${j}`}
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
                  onClick={() => {
                    if (a.trim()) setGone({ at: i, j, text: a, correct: q.correct === j });
                    update(i, { alternatives: q.alternatives.filter((_, k) => k !== j), correct: q.correct === j ? -1 : q.correct > j ? q.correct - 1 : q.correct });
                  }}
                >
                  Tirar
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          {error && spot === `a${i}` && (
            <p className='error' role='alert' ref={bringUp} style={{ margin: '4px 0 12px' }}>
              {error}
            </p>
          )}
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

      {gone && (
        <p className={`note ${s.gone}`} role='status'>
          {'q' in gone ? `Você removeu a questão ${gone.at + 1}.` : `Você tirou uma alternativa da questão ${gone.at + 1}.`}{' '}
          <button
            type='button'
            className='link'
            onClick={() => {
              if ('q' in gone) setQuestions(qs => [...qs.slice(0, gone.at), gone.q, ...qs.slice(gone.at)]);
              else {
                const { alternatives, correct } = questions[gone.at];
                update(gone.at, { alternatives: alternatives.toSpliced(gone.j, 0, gone.text).slice(0, 5), correct: gone.correct ? gone.j : correct >= gone.j ? correct + 1 : correct });
              }
              setGone(null);
            }}
          >
            Desfazer
          </button>
        </p>
      )}
      <div className={s.footer}>
        {questions.length < 40 && (
          <button type='button' className='btn soft' onClick={() => setQuestions(qs => [...qs, emptyQuestion()])}>
            Nova questão
          </button>
        )}
        <button className='btn' disabled={busy}>
          {busy ? 'Salvando' : `Salvar, ${ready.filter(Boolean).length} de ${questions.length} prontas`}
        </button>
        {error && spot === null && (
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
