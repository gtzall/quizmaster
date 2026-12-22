'use client';

import { useState } from 'react';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Host, Setup } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { useSession } from '@/lib/client/useSession';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = ['10', '20', '45'].map(v => ({ value: v, label: v }));

export function EstudoClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('matematica');
  const [count, setCount] = useState('10');
  const { session, waiting, open, play, retry, leave } = useSession('estudo');
  const areaLabel = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';
  const start = () => open({ source: 'enem', mode: 'estudo', year: Number(year), area, count: Number(count) }, 'estudo', `ENEM ${year}, ${areaLabel}`);

  return (
    <Host
      {...{ session, retry, leave }}
      setup={
        <Setup
          title='Estudar sem relógio'
          lead='Uma prova, no seu tempo. Pule, volte e veja a resposta quando quiser.'
          who='gotica'
          chosen={`ENEM ${year}`}
          facts={[areaLabel, `${count} questões`]}
          action='Abrir a prova'
          onStart={start}
          waiting={waiting}
          onResume={play}
        >
          <Choices name='area' legend='Área' options={AREA_OPTIONS} value={area} onChange={setArea} />
          <Choices name='count' legend='Quantas questões' options={COUNTS} value={count} onChange={setCount} />
          <Choices name='year' legend='Ano' options={yearOptions(years)} value={year} onChange={setYear} />
        </Setup>
      }
    >
      {(round, run) => <PracticeRunner key={run} study initial={round} onExit={leave} exitLabel='Escolher outra prova' />}
    </Host>
  );
}
