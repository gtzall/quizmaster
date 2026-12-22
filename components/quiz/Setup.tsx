'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Character, type CharacterId, type CharacterState } from '@/components/cast';
import { paint } from '@/lib/client/cast';
import type { SavedRound } from '@/lib/client/saved';
import type { useSession } from '@/lib/client/useSession';
import s from './setup.module.css';
import { ErrorState, QuestionSkeleton } from './States';

interface Props {
  title: string;
  lead: string;
  who: CharacterId;
  state?: CharacterState;
  /** The choice so far, big, next to the button. */
  chosen: string;
  facts: string[];
  action: string;
  onStart: () => void;
  waiting: SavedRound | null;
  onResume: (r: SavedRound) => void;
  children?: ReactNode;
  after?: ReactNode;
}

/** The choices on one side, and on the other who is waiting with the button. */
export function Setup({ title, lead, who, state = 'idle', chosen, facts, action, onStart, waiting, onResume, children, after }: Props) {
  return (
    <div className='wrap page'>
      <div className={s.setup} style={paint(who)}>
        <header className='head'>
          <h1>{title}</h1>
          <p>{lead}</p>
        </header>
        <div className={s.panel}>
          <div className={s.who}>
            <Character id={who} state={state} size='100%' follow />
          </div>
          <div className={s.go}>
            {waiting ? (
              <>
                <p className={s.chosen}>Você parou no meio.</p>
                <p className={s.facts}>
                  {waiting.label}: {waiting.answers.filter(a => a !== null).length} de {waiting.questions.length} respondidas.
                </p>
                <button className='btn wide' onClick={() => onResume(waiting)}>
                  Continuar
                </button>
                <button className='btn soft wide' onClick={onStart}>
                  Largar essa e começar outra
                </button>
              </>
            ) : (
              <>
                <p className={s.chosen}>{chosen}</p>
                <p className={s.facts}>{facts.join(', ')}</p>
                <button className='btn wide' onClick={onStart}>
                  {action}
                </button>
              </>
            )}
          </div>
        </div>
        {children && <div className={s.choices}>{children}</div>}
      </div>
      {after}
    </div>
  );
}

/** Setup, waiting and trouble around a round. */
export function Host({ session, retry, leave, setup, children }: Pick<ReturnType<typeof useSession>, 'session' | 'retry' | 'leave'> & { setup: ReactNode; children: (round: SavedRound, run: number) => ReactNode }) {
  if (session.status === 'setup') return setup;
  if (session.status === 'loading') return <QuestionSkeleton />;
  if (session.status === 'error') return <ErrorState message={session.message} onRetry={retry} onBack={() => leave(false)} />;
  return children(session.round, session.run);
}

function Ask({ onAsk }: { onAsk: (p: URLSearchParams) => boolean }) {
  const params = useSearchParams();
  const run = useRef(onAsk);
  useEffect(() => {
    run.current = onAsk;
  });
  useEffect(() => {
    // The address goes back to normal, so a refresh continues the round and does not start another.
    if (params.size && run.current(new URLSearchParams(params))) window.history.replaceState(null, '', window.location.pathname);
  }, [params]);
  return null;
}
/** Starts from the address: /treino?ja=1 goes straight to the first question. */
export const FromAddress = ({ onAsk }: { onAsk: (p: URLSearchParams) => boolean }) => (
  <Suspense fallback={null}>
    <Ask onAsk={onAsk} />
  </Suspense>
);
