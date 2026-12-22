'use client';

import { useState } from 'react';
import { ExamRunner } from '@/components/quiz/ExamRunner';
import { Host, Setup } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { useSession } from '@/lib/client/useSession';
import { SECONDS_PER_QUESTION } from '@/lib/game/scoring';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = [
  { value: '10', label: '10', note: 'aquecer' },
  { value: '20', label: '20', note: 'uma hora' },
  { value: '45', label: '45', note: 'uma área inteira' },
  { value: '90', label: '90', note: 'um dia de prova' },
];

export function ProvaClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('todas');
  const [count, setCount] = useState('20');
  const { session, waiting, open, play, retry, leave } = useSession('prova');
  const minutes = Math.round((Number(count) * (isEnemArea(area) ? SECONDS_PER_QUESTION[area] : 190)) / 60);
  const areaLabel = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';
  const start = () => open({ source: 'enem', mode: 'prova', year: Number(year), area, count: Number(count) }, 'prova', `ENEM ${year}, ${areaLabel}`);

  return (
    <Host
      {...{ session, retry, leave }}
      setup={
        <Setup
          title='Prova'
          lead='Questões reais e o relógio correndo no ritmo do exame. A correção só aparece quando você entrega.'
          who='nerd'
          chosen={`ENEM ${year}`}
          facts={[areaLabel, `${count} questões`, `${minutes} minutos`]}
          action='Começar a prova'
          onStart={start}
          waiting={waiting}
          onResume={play}
        >
          <Choices name='count' legend='Quantas questões' options={COUNTS} value={count} onChange={setCount} />
          <Choices name='area' legend='Área' options={AREA_OPTIONS} value={area} onChange={setArea} />
          <Choices name='year' legend='Ano' options={yearOptions(years)} value={year} onChange={setYear} />
          <p className='muted' style={{ maxWidth: '58ch' }}>
            São 3 min 20 s por questão em Natureza e Matemática e 3 minutos em Linguagens e Humanas, já descontada a hora da redação.
          </p>
        </Setup>
      }
    >
      {(round, run) => <ExamRunner key={run} initial={round} onExit={leave} />}
    </Host>
  );
}
