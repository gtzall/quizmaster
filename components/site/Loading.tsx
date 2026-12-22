export default function Loading() {
  return (
    <div className='wrap page' style={{ minHeight: '110svh' }} aria-busy='true' aria-label='Carregando'>
      <div className='skel' style={{ height: 'clamp(40px, 6vw, 64px)', width: 'min(420px, 70%)', marginBottom: 28 }} />
      <div className='skel' style={{ height: '44dvh', borderRadius: 38 }} />
    </div>
  );
}
