'use client';

import { useState } from 'react';
import { BookletSession } from '@/components/booklet/BookletSession';
import { ExamRunner } from '@/components/quiz/ExamRunner';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { SECONDS_PER_QUESTION } from '@/lib/game/scoring';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = [
  { value: '10', label: '10, para aquecer' },
  { value: '20', label: '20, cerca de uma hora' },
  { value: '45', label: '45, uma área inteira' },
  { value: '90', label: '90, um dia de prova' },
];

export function ProvaClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('todas');
  const [count, setCount] = useState('20');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [run, setRun] = useState(0);
  const { state, retry } = useQuestions(query);

  const perQ = isEnemArea(area) ? SECONDS_PER_QUESTION[area] : 190;
  const minutes = Math.round((Number(count) * perQ) / 60);
  const areaLabel = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';
  const back = () => {
    setQuery(null);
    setRun(0);
  };

  return (
    <BookletSession
      info={{ title: year, lines: [areaLabel, `${count} questões`, `${minutes} minutos`] }}
      action='Abrir o caderno'
      onStart={() => {
        setQuery({ source: 'enem', mode: 'prova', year: Number(year), area, count: Number(count) });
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
          <Chips name='count' legend='Questões' min={252} options={COUNTS} value={count} onChange={setCount} />
          <p style={{ maxWidth: '62ch' }}>
            O tempo segue o da prova de verdade: 3 min 20 s por questão em Natureza e Matemática, 3 minutos em Linguagens e Humanas, já descontada a
            hora da redação.
          </p>
        </>
      }
    >
      {closed => state.status === 'ready' && <ExamRunner questions={state.questions} ticket={state.ticket} notice={state.notice} label={`ENEM ${year}, ${areaLabel}`} waiting={closed} onExit={back} />}
    </BookletSession>
  );
}
