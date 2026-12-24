import { Lost } from '@/components/site/Lost';
import { AoVoltar } from '@/lib/client/online';
import s from './runner.module.css';

/** Shaped like the question that is coming. */
export function QuestionSkeleton() {
  return (
    <div className={s.stage} aria-busy='true' aria-label='Buscando as questões'>
      <div className={s.bar}>
        <div className='skel' style={{ flex: 1, height: 14 }} />
      </div>
      <div className={s.cols}>
        <div>
          <div className='skel' style={{ height: 18, width: 190, marginBottom: 18 }} />
          <div className='skel' style={{ height: 32, width: '94%', marginBottom: 10 }} />
          <div className='skel' style={{ height: 32, width: '62%' }} />
        </div>
        <div className={s.side}>
          {[0, 1, 2, 3].map(i => (
            <div key={i} className='skel' style={{ height: 68, borderRadius: 26, marginBottom: 11 }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry, onBack }: { message: string; onRetry: () => void; onBack: () => void }) {
  return (
    <Lost
      alert
      who='tilt'
      state='wrong'
      title='As questões não chegaram.'
      actions={
        <>
          <button className='btn' onClick={onRetry}>
            Tentar de novo
          </button>
          <button className='btn soft' onClick={onBack}>
            Mudar a escolha
          </button>
        </>
      }
    >
      <AoVoltar faz={onRetry} />
      {message}
    </Lost>
  );
}
