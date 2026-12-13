'use client';

import { Booklet } from '@/components/site/Booklet';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Booklet>
      <div className='sheet' role='alert' style={{ marginTop: 'clamp(24px, 5vw, 72px)' }}>
        <h1 style={{ fontSize: 'clamp(40px, 7vw, 104px)' }}>Deu um borrão aqui.</h1>
        <p style={{ margin: '20px 0 24px', maxWidth: '54ch' }}>Esta página falhou ao abrir. Tente de novo. Se continuar, volte daqui a pouco.</p>
        <button className='btn' onClick={reset}>
          Tentar de novo
        </button>
      </div>
    </Booklet>
  );
}
