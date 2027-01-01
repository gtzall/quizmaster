'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LETTERS } from '@/lib/questions/types';
import type { QuizRecord } from '@/lib/server/quizzes';
import s from './panel.module.css';

type Action = 'approve' | 'reject' | 'remove';
/** `doubtful` are the questions whose stored key may not be the one the author marked. */
export type Listed = QuizRecord & { doubtful: number[] };

function Row({ quiz, actions }: { quiz: Listed; actions: Action[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: Action) {
    setBusy(true);
    const res = await fetch(`/api/admin/quizzes/${quiz.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError('Não deu certo. Tente de novo.');
    router.refresh();
  }

  return (
    <li className={s.quiz}>
      <details>
        <summary>
          <strong>{quiz.title}</strong>
          <span>
            {quiz.subject}, {quiz.questions.length} questões, {quiz.by ? `por ${quiz.by}` : 'de alguém sem apelido'}
          </span>
        </summary>
        {quiz.description && <p className='muted'>{quiz.description}</p>}
        <ol className={s.questions}>
          {quiz.questions.map((q, i) => (
            <li key={i}>
              <b>{q.prompt}</b>
              <ul>
                {q.alternatives.map((a, j) => (
                  <li key={j} data-right={j === q.correct}>
                    {LETTERS[j]}. {a}
                    {j === q.correct && <span className='sr-only'>, marcada como certa</span>}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className='muted'>{q.explanation}</p>}
            </li>
          ))}
        </ol>
      </details>
      {quiz.doubtful.length > 0 && (
        <p className='note' style={{ marginTop: 10 }}>
          Confira a resposta certa {quiz.doubtful.length === 1 ? 'da questão' : 'das questões'} {quiz.doubtful.join(', ')}. Este quiz foi salvo quando o editor ainda trocava a certa se houvesse uma alternativa em branco
          antes dela, e o registro não diz se isso aconteceu aqui. O aviso some quando quem criou salvar de novo.
        </p>
      )}
      <div className={s.actions}>
        <Link className='btn soft small' href={`/quizzes/${quiz.id}`}>
          Abrir
        </Link>
        {actions.includes('approve') && (
          <button className='btn small' disabled={busy} onClick={() => act('approve')}>
            Aprovar
          </button>
        )}
        {actions.includes('reject') && (
          <button className='btn soft small' disabled={busy} onClick={() => act('reject')}>
            {actions.includes('approve') ? 'Recusar' : 'Tirar da lista'}
          </button>
        )}
        {confirmRemove ? (
          <>
            <button className='btn danger small' disabled={busy} onClick={() => act('remove')}>
              Apagar de vez
            </button>
            <button className='btn soft small' onClick={() => setConfirmRemove(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button className='btn danger small' onClick={() => setConfirmRemove(true)}>
            Apagar
          </button>
        )}
        {error && (
          <span className='error' role='alert'>
            {error}
          </span>
        )}
      </div>
    </li>
  );
}

export function ModerationPanel({ pending, approved, unread, reports }: { pending: Listed[]; approved: Listed[]; unread: number; /** Mistakes and messages nobody solved yet. */ reports: number }) {
  const router = useRouter();
  return (
    <div className={s.panel}>
      <section className={`card ${s.queue}`} aria-labelledby='fila'>
        <h2 id='fila'>{pending.length === 0 ? 'Nada na fila.' : pending.length === 1 ? '1 quiz esperando você' : `${pending.length} quizzes esperando você`}</h2>
        {pending.length === 0 ? (
          <p className='muted'>Quando alguém pedir para entrar na lista pública, o quiz aparece aqui com todas as questões abertas para ler.</p>
        ) : (
          <ul>
            {pending.map(q => (
              <Row key={q.id} quiz={q} actions={['approve', 'reject', 'remove']} />
            ))}
          </ul>
        )}
      </section>
      <aside className={s.side}>
        <Link className={`card ${s.go}`} href='/admin/explicacoes'>
          <h2>Explicações</h2>
          <p className='muted'>{unread === 0 ? 'Você leu todas. Dá para reler, editar ou esconder.' : `${unread === 1 ? 'Falta 1' : `Faltam ${unread}`} para ler. Aluno só vê a que você já leu.`}</p>
        </Link>
        <Link className={`card ${s.go}`} href='/admin/avisos'>
          <h2>Avisos</h2>
          <p className='muted'>{reports === 0 ? 'Nenhum erro avisado nem recado esperando você.' : `${reports === 1 ? 'Falta 1' : `Faltam ${reports}`} para resolver, entre erros avisados e recados.`}</p>
        </Link>
        <Link className={`card ${s.go}`} href='/admin/uso'>
          <h2>Uso</h2>
          <p className='muted'>Quantas rodadas, provas, redações e contas por dia, sem dizer de quem.</p>
        </Link>
        <section className='card' aria-labelledby='publicos'>
          <h2 id='publicos'>Na lista pública: {approved.length}</h2>
          {approved.length === 0 ? (
            <p className='muted'>Nenhum quiz aprovado ainda.</p>
          ) : (
            <ul>
              {approved.map(q => (
                <Row key={q.id} quiz={q} actions={['reject', 'remove']} />
              ))}
            </ul>
          )}
        </section>
        <button
          className='btn soft'
          onClick={async () => {
            await fetch('/api/admin/logout', { method: 'POST' });
            router.refresh();
          }}
        >
          Sair do admin
        </button>
      </aside>
    </div>
  );
}
