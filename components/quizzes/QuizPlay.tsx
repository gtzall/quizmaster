'use client';

import { useState } from 'react';
import { BookletSession } from '@/components/booklet/BookletSession';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import type { Question } from '@/lib/questions/types';

/** A user quiz, opened like any other booklet. The questions are already here. */
export function QuizPlay({ questions, title, subject, children }: { questions: Question[]; title: string; subject: string; children?: React.ReactNode }) {
  const [run, setRun] = useState(0);
  const start = () => setRun(r => r + 1);
  return (
    <BookletSession
      info={{ title: 'Quiz', lines: [subject, `${questions.length} questões`, 'Correção na hora'] }}
      action='Abrir o quiz'
      onStart={start}
      run={run}
      ready
      onRetry={start}
      onBack={() => setRun(0)}
      setup={children ?? <p style={{ maxWidth: '56ch', fontSize: 19 }}>Você marca uma alternativa e a correção sai na hora. No fim, a nota.</p>}
    >
      {() => <PracticeRunner key={run} questions={questions} mode='quiz' label={title} againLabel='Fazer de novo' onExit={() => setRun(0)} onAgain={start} />}
    </BookletSession>
  );
}
