'use client';

import { useState } from 'react';
import { ExamRunner } from '@/components/quiz/ExamRunner';
import { ErrorState, QuestionSkeleton } from '@/components/quiz/States';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { SECONDS_PER_QUESTION } from '@/lib/game/scoring';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNTS = [
  { value: '10', label: 'Mini (10)' },
  { value: '20', label: 'Meia (20)' },
  { value: '45', label: 'Área inteira (45)' },
  { value: '90', label: 'Dia de prova (90)' },
];

export function ProvaClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('todas');
  const [count, setCount] = useState('20');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const { state, retry } = useQuestions(query);

  const perQ = isEnemArea(area) ? SECONDS_PER_QUESTION[area] : 190;
  const minutes = Math.round((Number(count) * perQ) / 60);
  const label = `ENEM ${year}, ${isEnemArea(area) ? AREA_LABEL[area] : 'todas as áreas'}`;

  if (!query) {
    return (
      <div className='sheet' style={{ maxWidth: 860 }}>
        <Chips name='year' legend='Ano da prova' options={yearOptions(years)} value={year} onChange={setYear} />
        <Chips name='area' legend='Área' options={AREA_OPTIONS} value={area} onChange={setArea} />
        <Chips name='count' legend='Tamanho' options={COUNTS} value={count} onChange={setCount} />
        <p className='muted' style={{ maxWidth: '60ch' }}>
          Tempo: <strong>cerca de {minutes} minutos</strong>. Usamos o ritmo da prova real: 3 min 20 s por questão em Natureza e Matemática
          (5 horas para 90) e 3 minutos em Linguagens e Humanas (o primeiro dia tem 5 h 30, e reservamos 1 hora para a redação). A correção só
          aparece quando você entrega.
        </p>
        <button className='btn btn-pen' onClick={() => setQuery({ source: 'enem', year: Number(year), area, count: Number(count) })}>
          Começar a prova
        </button>
      </div>
    );
  }
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} onBack={() => setQuery(null)} />;
  if (state.status !== 'ready') return <QuestionSkeleton />;
  return <ExamRunner questions={state.questions} notice={state.notice} label={label} onExit={() => setQuery(null)} />;
}
