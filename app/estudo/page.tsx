import { Booklet, BookletHead } from '@/components/site/Booklet';
import { fetchEnemYears } from '@/lib/questions/enem';
import { pageMeta } from '@/lib/site';
import { EstudoClient } from './EstudoClient';

export const metadata = pageMeta('Modo estudo', 'Questões do ENEM sem relógio: escolha o ano e a área, responda no seu tempo e veja o gabarito com a fonte.', '/estudo');

export default async function EstudoPage() {
  const years = await fetchEnemYears();
  return (
    <Booklet>
      <BookletHead
        title='Modo estudo'
        fields={[
          { label: 'Tempo', value: 'sem relógio' },
          { label: 'Gabarito', value: 'quando você quiser ver' },
          { label: 'Instrução', value: 'Abra uma prova, tente, confira a resposta e a fonte. Volte e avance à vontade.', full: true },
        ]}
      />
      <EstudoClient years={years} />
    </Booklet>
  );
}
