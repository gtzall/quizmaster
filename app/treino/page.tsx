import { pageMeta } from '@/lib/site';
import { TreinoClient } from './TreinoClient';

export const metadata = pageMeta('Treino rápido', 'Dez questões do ENEM com correção na hora. Escolha a área ou o assunto e treine em poucos minutos.', '/treino');

export default function TreinoPage() {
  return <TreinoClient />;
}
