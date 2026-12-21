'use client';

import type { Outcome } from '@/lib/client/useRound';

export function RoundAfter({ over, outcome, onRetry }: { over: boolean; outcome: Outcome | 'waiting' | 'failed' | null; onRetry?: () => void; ticket: string | null }) {
  if (!over || !outcome || outcome === 'waiting') return null;
  if (outcome === 'failed')
    return (
      <p role='alert' style={{ marginTop: 24 }}>
        Os pontos desta rodada ainda não foram enviados. <button className='link-btn' onClick={onRetry}>Enviar de novo</button>
      </p>
    );
  return outcome.score ? <p style={{ marginTop: 24 }}>{outcome.score.gained} pontos no ranking.</p> : null;
}
