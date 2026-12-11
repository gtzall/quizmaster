/** Skeleton shaped like a question sheet. */
export function QuestionSkeleton() {
  return (
    <div className='sheet' aria-busy='true' aria-label='Carregando questões'>
      <div className='skel' style={{ height: 26, width: '38%', marginBottom: 22 }} />
      <div className='skel' style={{ height: 16, width: '92%', marginBottom: 10 }} />
      <div className='skel' style={{ height: 16, width: '86%', marginBottom: 10 }} />
      <div className='skel' style={{ height: 16, width: '64%', marginBottom: 28 }} />
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
          <div className='skel' style={{ width: 34, height: 34, borderRadius: '50%' }} />
          <div className='skel' style={{ height: 16, width: `${50 + ((i * 13) % 35)}%` }} />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, onBack }: { message: string; onRetry?: () => void; onBack?: () => void }) {
  return (
    <div className='sheet' role='alert'>
      <h2 style={{ fontSize: 32, marginBottom: 10 }}>Não deu para carregar.</h2>
      <p className='muted'>{message}</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {onRetry && <button className='btn' onClick={onRetry}>Tentar de novo</button>}
        {onBack && <button className='btn btn-ghost' onClick={onBack}>Mudar a escolha</button>}
      </div>
    </div>
  );
}
