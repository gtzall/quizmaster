import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';
import { TreinoClient } from './TreinoClient';

export const metadata = pageMeta('Treino rápido', 'Dez questões do ENEM com correção na hora. Escolha a área e treine em poucos minutos.', '/treino');

export default function TreinoPage() {
  return (
    <Booklet>
      <BookletHead
        title='Treino rápido'
        fields={[
          { label: 'Questões', value: '10' },
          { label: 'Correção', value: 'na hora, questão por questão' },
          { label: 'Instrução', value: 'Bom para os quinze minutos antes da aula. Marque e veja se acertou.', full: true },
        ]}
      />
      <TreinoClient />
    </Booklet>
  );
}
