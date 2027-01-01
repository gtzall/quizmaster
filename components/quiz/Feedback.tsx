'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { messageOf } from '@/lib/client/api';
import { canKeep, keep } from '@/lib/client/notebook';
import { REASONS } from '@/lib/game/review';
import { podeAvisar, type Onde } from '@/lib/avisos';
import { topicById } from '@/lib/questions/topics';
import type { Question } from '@/lib/questions/types';
import { Reportar } from '@/components/avisos/Reportar';
import { Faixa } from '@/components/faixa/Faixa';
import { isShort } from './QuestionView';
import { Why } from './Why';
import s from './runner.module.css';

interface Props {
  question: Question;
  open: boolean;
  choice: number | null;
  run: number;
  account: boolean;
  onNext: () => void;
  nextLabel: string;
  /** Where in the site this is, for who reports a mistake. */
  onde: Onde;
  /** Says something else in place of the usual title and text, as the duel does. */
  title?: string;
  text?: ReactNode;
  /** Text reaches the edge of the sheet: she stands on it, not over the options. */
  tight?: boolean;
  /** Whoever stands behind the sheet. */
  children: ReactNode;
}

const PRAISE = ['Isso.', 'Certa.', 'Boa.', 'É essa mesmo.'];

/** The sheet that comes up with the answer: what happened, why, and what to do about it. */
export function Feedback({ question, open, choice, run, account, onNext, nextLabel, onde, title, text, tight = !isShort(question), children }: Props) {
  const q = question;
  const [kept, setKept] = useState<'no' | 'asking' | 'yes'>('no');
  const [problem, setProblem] = useState<string | null>(null);
  const letter = q.alternatives[q.correct]?.letter;
  const right = choice === q.correct;
  const topic = topicById(q.topic);

  const heading = title ?? (right ? (run >= 3 ? `${run} seguidas.` : PRAISE[q.id.length % PRAISE.length]) : choice === null ? `A certa é a ${letter}.` : `Quase. A certa é a ${letter}.`);

  const save = async (why?: number) => {
    setProblem(null);
    try {
      await keep(q, account, why);
      setKept(why === undefined && !right && choice !== null ? 'asking' : 'yes');
    } catch (e) {
      setProblem(messageOf(e));
    }
  };

  return (
    <section className={s.sheet} data-sheet data-open={open} data-right={right} data-tight={tight} aria-label='Correção' inert={!open}>
      <div className={s.who} aria-hidden='true'>
        {children}
      </div>
      <div className={s.paper}>
        {right && open && (
          <div className={s.acertou} aria-hidden='true'>
            <Faixa>Acertou</Faixa>
          </div>
        )}
        <span className={s.grip} aria-hidden='true' />
        <h3>{heading}</h3>
        <div className={s.why}>
          {text ??
            (q.explanation || q.review ? (
              <Why question={q} />
            ) : (
              <p>
                {q.source === 'enem' ? 'O INEP divulga só o gabarito desta questão.' : 'Quem fez a questão não deixou explicação.'}
                {topic && !right && (
                  <>
                    {' '}
                    O assunto é {topic.label.toLowerCase()}: dá para <Link href={`/treino?assunto=${topic.id}`}>treinar só ele</Link> depois.
                  </>
                )}
              </p>
            ))}
        </div>
        {kept === 'asking' ? (
          <fieldset className={s.reasons}>
            <legend>Volta amanhã. O que aconteceu?</legend>
            {REASONS.map((r, i) => (
              <button key={r} type='button' onClick={() => void save(i)}>
                {r}
              </button>
            ))}
          </fieldset>
        ) : null}
        {problem && (
          <p className='error' role='alert'>
            {problem}
          </p>
        )}
        <div className={s.actions}>
          <button className='btn wide' onClick={onNext}>
            {nextLabel}
          </button>
          {canKeep(q) && kept !== 'asking' && (
            <button className='btn soft wide' disabled={kept === 'yes'} onClick={() => void save()}>
              {kept === 'yes' ? 'Guardada, volta amanhã' : 'Guardar para revisar'}
            </button>
          )}
        </div>
        {podeAvisar(q.id) && <Reportar sobre='questao' id={q.id} nome='a questão' onde={onde} className={s.avisar} />}
      </div>
    </section>
  );
}
