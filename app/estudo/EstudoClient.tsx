'use client';

import { useState } from 'react';
import { BookletSession } from '@/components/booklet/BookletSession';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '45', label: '45' },
];

export function EstudoClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('matematica');
  const [count, setCount] = useState('10');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [run, setRun] = useState(0);
  const { state, retry } = useQuestions(query);
  const areaLabel = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';
  const back = () => {
    setQuery(null);
    setRun(0);
  };

  return (
    <BookletSession
      info={{ title: year, lines: [areaLabel, `${count} questões`, 'Sem relógio'] }}
      action='Abrir o caderno'
      onStart={() => {
        setQuery({ source: 'enem', mode: 'estudo', year: Number(year), area, count: Number(count) });
        setRun(1);
      }}
      run={run}
      ready={state.status === 'ready'}
      error={state.status === 'error' ? state.message : null}
      onRetry={retry}
      onBack={back}
      setup={
        <>
          <Chips name='year' legend='Ano' min={88} options={yearOptions(years)} value={year} onChange={setYear} />
          <Chips name='area' legend='Área' options={AREA_OPTIONS} value={area} onChange={setArea} />
          <Chips name='count' legend='Questões' min={88} options={COUNTS} value={count} onChange={setCount} />
        </>
      }
    >
      {() => state.status === 'ready' && <PracticeRunner study questions={state.questions} ticket={state.ticket} notice={state.notice} mode='estudo' label={`ENEM ${year}, ${areaLabel}`} onExit={back} />}
    </BookletSession>
  );
}
