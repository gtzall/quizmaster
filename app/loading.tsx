import { Booklet } from '@/components/site/Booklet';

export default function Loading() {
  return (
    <Booklet>
      <div className='booklet-head' aria-busy='true' aria-label='Carregando'>
        <div className='skel' style={{ height: 'clamp(46px, 8vw, 112px)', width: 'min(620px, 80%)', background: 'var(--cor-deep)' }} />
      </div>
      <div className='sheet' style={{ minHeight: '46dvh' }} />
    </Booklet>
  );
}
