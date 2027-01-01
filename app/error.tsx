'use client';

import { usePathname } from 'next/navigation';
import { Lost } from '@/components/site/Lost';
import { parteDoSite } from '@/lib/contato';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const aqui = usePathname();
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
      Esta página falhou ao abrir. Tente de novo. Se continuar, volte daqui a pouco: o que você já respondeu está guardado.{' '}
      {/* A whole load on purpose: whatever broke here does not come along. */}
      <a href={`/contato?assunto=problema&de=${parteDoSite(aqui)}`}>Contar o que aconteceu</a>.
    </Lost>
  );
}
