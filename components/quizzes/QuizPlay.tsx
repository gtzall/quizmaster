'use client';

import { Favoritar } from '@/components/favoritos/Favoritar';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { Host, Setup } from '@/components/quiz/Setup';
import { useSession } from '@/lib/client/useSession';
import { chaveDe } from '@/lib/favoritos';
import type { Question } from '@/lib/questions/types';

/** A quiz someone made. The questions are already here, so it opens at once. */
export function QuizPlay({ id, questions, title, lead, subject, children }: { id: string; questions: Question[]; title: string; lead: string; subject: string; children?: React.ReactNode }) {
  const { session, waiting, play, retry, leave } = useSession(`quiz-${id}`);
  const start = () =>
    play({ slot: `quiz-${id}`, mode: 'quiz', label: title, at: Date.now(), notice: null, ticket: null, questions, answers: questions.map(() => null), revealed: questions.map(() => false), receipts: [], index: 0, done: false });
  return (
    <Host
      {...{ session, retry, leave }}
      setup={
        <Setup title={title} lead={lead} who='estilosa' chosen={subject} facts={[`${questions.length} questões`, 'correção na hora']} action='Começar' onStart={start} waiting={waiting} onResume={play}>
          <div>
            <Favoritar k={chaveDe('quiz', id)} nome={title} jeito='botao' />
          </div>
          {children}
        </Setup>
      }
    >
      {(round, run) => <PracticeRunner key={run} initial={round} onExit={leave} exitLabel='Voltar ao quiz' onAgain={start} againLabel='Fazer de novo' />}
    </Host>
  );
}
