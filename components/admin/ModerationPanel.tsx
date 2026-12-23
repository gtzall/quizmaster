'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { QuizRecord } from '@/lib/server/quizzes';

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
    <li style={{ padding: '20px 0' }}>
      <details>
        <summary style={{ cursor: 'pointer' }}>
          <strong style={{ fontFamily: 'var(--display)', fontSize: 23 }}>{quiz.title}</strong>{' '}
          <span className='muted'>
            {quiz.subject}, {quiz.questions.length} questões, {quiz.by ? `por ${quiz.by}` : 'de alguém sem apelido'}
          </span>
        </summary>
        <ol style={{ marginTop: 12, paddingLeft: 22, listStyle: 'decimal' }}>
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
      {quiz.doubtful.length > 0 && (
        <p className='note' style={{ marginTop: 10 }}>
          Confira a resposta certa {quiz.doubtful.length === 1 ? 'da questão' : 'das questões'} {quiz.doubtful.join(', ')}. Este quiz foi salvo quando o editor ainda trocava a certa se houvesse uma alternativa em branco antes dela, e o registro não diz se isso aconteceu aqui. O aviso some quando quem criou salvar de novo.
        </p>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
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
        {error && <span className='error' role='alert'>{error}</span>}
      </div>
    </li>
  );
}

export function ModerationPanel({ pending, approved }: { pending: Listed[]; approved: Listed[] }) {
  const router = useRouter();
  return (
    <div className='card'>
      <section aria-labelledby='fila' style={{ marginBottom: 48 }}>
        <h2 id='fila'>
          Fila de moderação ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className='muted'>Nada esperando revisão.</p>
        ) : (
          <ul>
            {pending.map(q => (
              <Row key={q.id} quiz={q} actions={['approve', 'reject', 'remove']} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby='publicos'>
        <h2 id='publicos'>
          Na lista pública ({approved.length})
        </h2>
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
      <Link className='btn soft' href='/admin/explicacoes' style={{ marginTop: 36, marginRight: 10 }}>
        Ler as explicações
      </Link>
      <button
        className='btn soft'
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
