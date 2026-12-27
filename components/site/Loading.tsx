import { Espia } from '@/components/brand/Espia';

export default function Loading() {
  return (
    <div className='wrap page' style={{ minHeight: '110svh' }} aria-busy='true' aria-label='Carregando'>
      <Espia state='waiting' size={72} />
      <div className='skel' style={{ height: 'clamp(40px, 6vw, 64px)', width: 'min(420px, 70%)', margin: '20px 0 28px' }} />
      <div className='skel' style={{ height: '44dvh', borderRadius: 38 }} />
    </div>
  );
}
