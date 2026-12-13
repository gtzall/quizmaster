/** Skeleton shaped like a question sheet. */
export function QuestionSkeleton() {
  return (
    <div className='sheet' aria-busy='true' aria-label='Carregando questões'>
      <div className='skel' style={{ height: 34, width: 'min(260px, 60%)', marginBottom: 34 }} />
      <div className='skel' style={{ height: 16, width: '92%', marginBottom: 12 }} />
      <div className='skel' style={{ height: 16, width: '86%', marginBottom: 12 }} />
      <div className='skel' style={{ height: 16, width: '64%', marginBottom: 34 }} />
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
          <div className='skel' style={{ width: 34, height: 34, borderRadius: '50%' }} />
          <div className='skel' style={{ height: 16, width: `${40 + ((i * 13) % 35)}%` }} />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, onBack }: { message: string; onRetry?: () => void; onBack?: () => void }) {
  return (
    <div className='sheet' role='alert'>
      <h2 style={{ fontSize: 'clamp(32px, 4vw, 52px)', marginBottom: 14 }}>As questões não chegaram.</h2>
      <p style={{ marginBottom: 24 }}>{message}</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {onRetry && <button className='btn' onClick={onRetry}>Tentar de novo</button>}
        {onBack && <button className='btn btn-ghost' onClick={onBack}>Mudar a escolha</button>}
      </div>
    </div>
  );
}
