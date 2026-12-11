'use client';

import { useState } from 'react';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import type { Question } from '@/lib/questions/types';

export function QuizPlay({ questions, title }: { questions: Question[]; title: string }) {
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  if (!started) {
    return (
      <button className='btn btn-pen' onClick={() => setStarted(true)}>
        Responder o quiz
      </button>
    );
  }
  return (
    <PracticeRunner
      key={round}
      questions={questions}
      mode='quiz'
      label={title}
      onExit={() => setStarted(false)}
      onAgain={() => setRound(r => r + 1)}
    />
  );
}
