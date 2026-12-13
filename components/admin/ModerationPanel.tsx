'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { QuizRecord } from '@/lib/server/quizzes';

type Action = 'approve' | 'reject' | 'remove';

function Row({ quiz, actions }: { quiz: QuizRecord; actions: Action[] }) {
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
    <li style={{ padding: '18px 0', borderBottom: '1px solid var(--hair)' }}>
      <details>
        <summary style={{ cursor: 'pointer' }}>
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 500 }}>{quiz.title}</strong>{' '}
          <span className='muted'>
            {quiz.subject}, {quiz.questions.length} questões, por {quiz.ownerName}
          </span>
        </summary>
        <ol style={{ marginTop: 12 }}>
          {quiz.questions.map((q, i) => (
            <li key={i} style={{ marginBottom: 10 }}>
              {q.prompt}
              <br />
              <span className='muted'>
                Certa: {q.alternatives[q.correct]}. Outras: {q.alternatives.filter((_, j) => j !== q.correct).join('; ')}
              </span>
            </li>
          ))}
        </ol>
      </details>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <Link className='btn btn-ghost btn-small' href={`/quizzes/${quiz.id}`}>
          Abrir
        </Link>
        {actions.includes('approve') && (
          <button className='btn btn-small' disabled={busy} onClick={() => act('approve')}>
            Aprovar
          </button>
        )}
        {actions.includes('reject') && (
          <button className='btn btn-ghost btn-small' disabled={busy} onClick={() => act('reject')}>
            {actions.includes('approve') ? 'Recusar' : 'Tirar da lista'}
          </button>
        )}
        {confirmRemove ? (
          <>
            <button className='btn btn-danger btn-small' disabled={busy} onClick={() => act('remove')}>
              Apagar de vez
            </button>
            <button className='btn btn-ghost btn-small' onClick={() => setConfirmRemove(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button className='btn btn-danger btn-small' onClick={() => setConfirmRemove(true)}>
            Apagar
          </button>
        )}
        {error && <span className='form-error'>{error}</span>}
      </div>
    </li>
  );
}

export function ModerationPanel({ pending, approved }: { pending: QuizRecord[]; approved: QuizRecord[] }) {
  const router = useRouter();
  return (
    <div className='sheet'>
      <section aria-labelledby='fila' style={{ marginBottom: 48 }}>
        <h2 id='fila' style={{ fontSize: 34, marginBottom: 12 }}>
          Fila de moderação ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className='muted'>Nada esperando revisão.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, borderTop: '2px solid var(--ink)' }}>
            {pending.map(q => (
              <Row key={q.id} quiz={q} actions={['approve', 'reject', 'remove']} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby='publicos'>
        <h2 id='publicos' style={{ fontSize: 34, marginBottom: 12 }}>
          Na lista pública ({approved.length})
        </h2>
        {approved.length === 0 ? (
          <p className='muted'>Nenhum quiz aprovado ainda.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, borderTop: '2px solid var(--ink)' }}>
            {approved.map(q => (
              <Row key={q.id} quiz={q} actions={['reject', 'remove']} />
            ))}
          </ul>
        )}
      </section>
      <button
        className='btn btn-ghost'
        style={{ marginTop: 36 }}
        onClick={async () => {
          await fetch('/api/admin/logout', { method: 'POST' });
          router.refresh();
        }}
      >
        Sair do admin
      </button>
    </div>
  );
}
