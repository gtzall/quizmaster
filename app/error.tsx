'use client';

import { Lost } from '@/components/site/Lost';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Lost
      alert
      who='tilt'
      state='wrong'
      title='Deu tilt.'
      actions={
        <button className='btn' onClick={reset}>
          Tentar de novo
        </button>
      }
    >
      Esta página falhou ao abrir. Tente de novo. Se continuar, volte daqui a pouco: o que você já respondeu está guardado.
    </Lost>
  );
}
