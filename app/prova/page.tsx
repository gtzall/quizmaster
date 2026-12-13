import { Booklet, BookletHead } from '@/components/site/Booklet';
import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { ProvaClient } from './ProvaClient';

export const metadata = pageMeta('Prova ENEM', 'Simulado com questões reais do ENEM, cronometrado no ritmo da prova e com resultado por área.', '/prova');

export default async function ProvaPage() {
  const years = await fetchEnemYears();
  return (
    <Booklet>
      <BookletHead letter='A' title='Prova' fields={[{ label: 'Instrução', value: 'Questões reais, relógio correndo e cartão-resposta. A correção só aparece quando você entrega.', full: true }]} />
      <ProvaClient years={years} />
    </Booklet>
  );
}
