import { pageMeta } from '@/lib/site';
import { TreinoClient } from './TreinoClient';

export const metadata = pageMeta('Treino rápido', 'Dez questões do ENEM com correção na hora. Escolha a área e treine em poucos minutos.', '/treino');

export default function TreinoPage() {
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Treino rápido</h1>
        <p>Dez questões, correção na hora. Bom para os quinze minutos antes da aula.</p>
      </header>
      <TreinoClient />
    </div>
  );
}
