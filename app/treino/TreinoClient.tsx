'use client';

import { useState } from 'react';
import { BookletSession } from '@/components/booklet/BookletSession';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { AREA_OPTIONS } from '@/lib/questions/options';

const SUBJECTS = [
  ...AREA_OPTIONS.map(o => ({ ...o, label: o.value === 'todas' ? 'ENEM, todas as áreas' : o.label })),
  { value: 'opentdb', label: 'Conhecimentos gerais (em inglês)' },
];

export function TreinoClient() {
  const [subject, setSubject] = useState('todas');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [run, setRun] = useState(0);
  const { state, retry } = useQuestions(query);
  const label = SUBJECTS.find(s => s.value === subject)?.label ?? 'Treino';

  const start = () => {
    setRun(r => r + 1);
    setQuery(subject === 'opentdb' ? { source: 'opentdb', mode: 'treino', count: 10 } : { source: 'enem', mode: 'treino', year: 'any', area: subject, count: 10 });
    retry();
  };
  const back = () => {
    setQuery(null);
    setRun(0);
  };

  return (
    <BookletSession
      info={{ title: 'Treino', lines: [label, '10 questões', 'Correção na hora'] }}
      action='Abrir o caderno'
      onStart={start}
      run={run}
      ready={state.status === 'ready'}
      error={state.status === 'error' ? state.message : null}
      onRetry={retry}
      onBack={back}
      setup={
        <>
          <Chips name='subject' legend='O que você quer treinar?' min={270} options={SUBJECTS} value={subject} onChange={setSubject} />
          <p style={{ maxWidth: '62ch' }}>
            {subject === 'opentdb'
              ? 'Dez questões do Open Trivia DB, escritas em inglês.'
              : 'Dez questões de um ano sorteado do ENEM. O ano aparece em cada uma.'}{' '}
            Você marca e a correção sai na hora, com explicação quando a fonte tiver uma.
          </p>
        </>
      }
    >
      {() => state.status === 'ready' && <PracticeRunner key={run} questions={state.questions} ticket={state.ticket} notice={state.notice} mode='treino' label={label} onExit={back} onAgain={start} />}
    </BookletSession>
  );
}
