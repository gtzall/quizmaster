'use client';

import { useState } from 'react';
import { QuestionView } from '@/components/quiz/QuestionView';
import type { Question } from '@/lib/questions/types';

/** Question 2 of the home page: a small one to answer right there. */
export function HeroQuestion({ questions }: { questions: Question[] }) {
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const q = questions[i % questions.length];
  return (
    <>
      {/* The keys 1 to 5 belong to question 1 on this page. */}
      <QuestionView key={q.id} question={q} index={1 + (i % questions.length)} selected={choice} reveal={choice !== null} onSelect={setChoice} keyboard={false} />
      {choice !== null && (
        <button
          className='btn'
          style={{ marginTop: 24 }}
          onClick={() => {
            setI(n => n + 1);
            setChoice(null);
          }}
        >
          Mais uma
        </button>
      )}
    </>
  );
}
