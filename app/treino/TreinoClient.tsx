'use client';

import { useState } from 'react';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { ErrorState, QuestionSkeleton } from '@/components/quiz/States';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { AREA_OPTIONS } from '@/lib/questions/options';

const SUBJECTS = [...AREA_OPTIONS.map(o => ({ ...o, label: o.value === 'todas' ? 'ENEM, todas as áreas' : o.label })), { value: 'opentdb', label: 'Conhecimentos gerais (em inglês)' }];

export function TreinoClient() {
  const [subject, setSubject] = useState('todas');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [round, setRound] = useState(0);
  const { state, retry } = useQuestions(query);

  const start = () => {
    setRound(r => r + 1);
    setQuery(subject === 'opentdb' ? { source: 'opentdb', count: 10 } : { source: 'enem', year: 'any', area: subject, count: 10 });
    retry();
  };
  const label = SUBJECTS.find(s => s.value === subject)?.label ?? 'Treino';

  if (!query) {
    return (
      <div className='sheet' style={{ maxWidth: 760 }}>
        <Chips name='subject' legend='O que você quer treinar?' options={SUBJECTS} value={subject} onChange={setSubject} />
        <p className='muted'>
          Dez questões de um ano sorteado do ENEM. Você marca e a correção aparece na hora, com a explicação quando a fonte tiver uma.
          {subject === 'opentdb' && ' As questões de conhecimentos gerais vêm do Open Trivia DB e estão em inglês.'}
        </p>
        <button className='btn btn-pen' onClick={start}>Começar treino</button>
      </div>
    );
  }
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} onBack={() => setQuery(null)} />;
  if (state.status !== 'ready') return <QuestionSkeleton />;
  return <PracticeRunner key={`${round}-${state.questions[0]?.id}`} questions={state.questions} notice={state.notice} mode='treino' label={label} onExit={() => setQuery(null)} onAgain={start} />;
}
