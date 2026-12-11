'use client';

import { useState } from 'react';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { ErrorState, QuestionSkeleton } from '@/components/quiz/States';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = [
  { value: '10', label: '10 questões' },
  { value: '20', label: '20 questões' },
  { value: '45', label: '45 questões' },
];

export function EstudoClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('matematica');
  const [count, setCount] = useState('10');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const { state, retry } = useQuestions(query);

  if (!query) {
    return (
      <div className='sheet' style={{ maxWidth: 860 }}>
        <Chips name='year' legend='Ano da prova' options={yearOptions(years)} value={year} onChange={setYear} />
        <Chips name='area' legend='Área' options={AREA_OPTIONS} value={area} onChange={setArea} />
        <Chips name='count' legend='Quantas questões' options={COUNTS} value={count} onChange={setCount} />
        <button className='btn btn-pen' onClick={() => setQuery({ source: 'enem', year: Number(year), area, count: Number(count) })}>
          Abrir a prova
        </button>
      </div>
    );
  }
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} onBack={() => setQuery(null)} />;
  if (state.status !== 'ready') return <QuestionSkeleton />;
  const label = `ENEM ${year}, ${isEnemArea(area) ? AREA_LABEL[area] : 'todas as áreas'}`;
  return <PracticeRunner study questions={state.questions} notice={state.notice} mode='estudo' label={label} onExit={() => setQuery(null)} />;
}
