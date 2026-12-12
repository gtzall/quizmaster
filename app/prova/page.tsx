import { Booklet, BookletHead } from '@/components/site/Booklet';
import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { ProvaClient } from './ProvaClient';

export const metadata = pageMeta('Prova ENEM', 'Simulado com questões reais do ENEM, cronometrado no ritmo da prova e com resultado por área.', '/prova');

export default async function ProvaPage() {
  const years = await fetchEnemYears();
  return (
    <Booklet wide>
      <BookletHead
        title='Prova ENEM'
        fields={[
          { label: 'Provas', value: `${years[years.length - 1]} a ${years[0]}` },
          { label: 'Tempo', value: 'no ritmo do exame' },
          { label: 'Resultado', value: 'por área, depois de entregar' },
          { label: 'Instrução', value: 'Questões reais, relógio correndo e cartão-resposta. A correção só aparece quando você entrega.', full: true },
        ]}
      />
      <ProvaClient years={years} />
    </Booklet>
  );
}
