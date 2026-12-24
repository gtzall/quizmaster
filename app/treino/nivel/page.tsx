import { pageMeta } from '@/lib/site';
import { NivelClient } from './NivelClient';

export const metadata = pageMeta('Subir de nível', 'Questões do ENEM separadas por dificuldade, com a medida publicada pelo INEP. Acertou sete de dez, sobe de nível.', '/treino/nivel');

export default function NivelPage() {
  return <NivelClient />;
}
