'use client';

import { useState } from 'react';
import { QuestionView } from '@/components/quiz/QuestionView';
import type { Question } from '@/lib/questions/types';

/** A real question right on the landing page: answer it with 1 to 5. */
export function HeroQuestion({ questions }: { questions: Question[] }) {
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const q = questions[i % questions.length];
  return (
    <div className='sheet' style={{ transform: 'rotate(0.6deg)' }}>
      <QuestionView key={q.id} question={q} index={i % questions.length} total={questions.length} selected={choice} reveal={choice !== null} onSelect={setChoice} />
      {choice !== null && (
        <button
          className='btn btn-pen'
          style={{ marginTop: 20 }}
          onClick={() => {
            setI(n => n + 1);
            setChoice(null);
          }}
        >
          Outra questão
        </button>
      )}
    </div>
  );
}
