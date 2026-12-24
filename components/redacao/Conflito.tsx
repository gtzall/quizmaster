'use client';

import { Sheet } from '@/components/ui/Sheet';
import type { useRedacao } from '@/lib/client/redacoes';
import type { Redacao } from '@/lib/redacao/tipos';

const quando = (ms: number) => new Date(ms).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const tamanho = (r: Redacao) => {
  const p = r.texto.split(/\s+/).filter(Boolean);
  return `${p.length} palavras, mudada em ${quando(r.mudada)}${p.length ? `, termina em “${p.slice(-6).join(' ')}”` : ''}`;
};

/** The same essay was changed in another device. Nothing is chosen for the student. */
export function Conflito({ redacao, conflito, resolver }: { redacao: Redacao; conflito: ReturnType<typeof useRedacao>['conflito']; resolver: ReturnType<typeof useRedacao>['resolver'] }) {
  const la = conflito && conflito !== 'apagada' ? conflito.redacao : null;
  return (
    <Sheet open={!!conflito} onClose={() => resolver('duas')} label='Duas cópias da redação'>
      <h2 style={{ fontSize: 28, paddingRight: 48 }}>{la ? 'Esta redação mudou em outro aparelho.' : 'Esta redação foi apagada em outro aparelho.'}</h2>
      <div className='stack' style={{ margin: '14px 0 20px' }}>
        <p>
          <strong>A daqui:</strong> {tamanho(redacao)}.
        </p>
        {la && (
          <p>
            <strong>A da conta:</strong> {tamanho(la)}.
          </p>
        )}
      </div>
      <div className='stack'>
        {la && (
          <button className='btn wide' onClick={() => resolver('duas')}>
            Guardar as duas
          </button>
        )}
        <button className={`btn wide ${la ? 'soft' : ''}`} onClick={() => resolver('esta')}>
          Ficar com a daqui
        </button>
        <button className='btn soft wide' onClick={() => resolver('outra')}>
          {la ? 'Ficar com a da conta' : 'Deixar apagada'}
        </button>
      </div>
    </Sheet>
  );
}
