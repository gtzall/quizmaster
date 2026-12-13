'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Two-step delete, no window.confirm. */
export function DeleteQuiz({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!asking) {
    return (
      <button className='btn btn-danger btn-small' onClick={() => setAsking(true)}>
        Apagar
      </button>
    );
  }
  return (
    <span role='group' aria-label={`Confirmar exclusão de ${title}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span>Apagar de vez?</span>
      <button
        className='btn btn-danger btn-small'
        onClick={async () => {
          const res = await fetch(`/api/quizzes/${id}`, { method: 'DELETE' }).catch(() => null);
          if (!res?.ok) return setError('Não deu para apagar.');
          // The quiz page itself is gone now, so always land on the list.
          router.replace('/meus-quizzes');
          router.refresh();
        }}
      >
        Sim, apagar
      </button>
      <button className='btn btn-ghost btn-small' onClick={() => setAsking(false)}>
        Cancelar
      </button>
      {error && <span className='form-error'>{error}</span>}
    </span>
  );
}
