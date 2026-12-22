'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Options, Reading } from '@/components/quiz/QuestionView';
import type { Question } from '@/lib/questions/types';
import s from './home.module.css';

/** One small question to answer right on the page. */
export function TryOne({ questions }: { questions: Question[] }) {
  const [at, setAt] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const q = questions[at % questions.length];
  return (
    <div>
      <Reading question={q} index={at} heading='h3' />
      <div style={{ marginTop: 20 }}>
        <Options question={q} selected={choice} reveal={choice !== null} onSelect={setChoice} keyboard={false} />
      </div>
      {choice !== null && (
        <div className={s.after}>
          {q.explanation && <p className='note'>{q.explanation}</p>}
          <div className='row'>
            <Link className='btn' href='/treino?ja=1'>
              Responder dez de verdade
            </Link>
            <button
              className='btn soft'
              onClick={() => {
                setChoice(null);
                setAt(n => n + 1);
              }}
            >
              Outra
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
