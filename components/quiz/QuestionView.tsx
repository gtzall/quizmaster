'use client';

import { useEffect } from 'react';
import type { Question } from '@/lib/questions/types';
import { Markdown } from './Markdown';
import { PenCircle, PenStrike } from './PenMarks';
import s from './question.module.css';

interface Props {
  question: Question;
  index: number;
  total: number;
  selected: number | null;
  /** Show the right answer and mark the choice. */
  reveal: boolean;
  onSelect: (choice: number) => void;
  disabled?: boolean;
  /** Listen to keys 1 to 5 and A to E. */
  keyboard?: boolean;
  headingLevel?: 'h2' | 'h3';
}

const KEYS = ['1', '2', '3', '4', '5'];

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export function QuestionView({ question, index, total, selected, reveal, onSelect, disabled = false, keyboard = true, headingLevel = 'h2' }: Props) {
  const locked = disabled || reveal;

  useEffect(() => {
    if (!keyboard || locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      let i = KEYS.indexOf(e.key);
      if (i < 0) i = 'abcde'.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < question.alternatives.length) {
        e.preventDefault();
        onSelect(i);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, locked, onSelect, question.alternatives.length]);

  const Heading = headingLevel;
  const isRight = reveal && selected === question.correct;

  return (
    <article lang={question.lang === 'en' ? 'en' : undefined} aria-labelledby={`q-${question.id}`}>
      <div className={s.head}>
        <Heading id={`q-${question.id}`} className={s.count}>
          Questão {index + 1} <span className='muted'>de {total}</span>
        </Heading>
        <span className={s.source}>{question.sourceLabel}</span>
      </div>

      {question.context && <Markdown text={question.context} className={s.context} />}
      {question.prompt && <p className={s.prompt}>{question.prompt}</p>}

      <ol className={s.list} aria-label='Alternativas'>
        {question.alternatives.map((alt, i) => {
          const isCorrect = reveal && i === question.correct;
          const isWrongPick = reveal && i === selected && i !== question.correct;
          const cls = [s.option, selected === i && !reveal ? s.selected : '', isCorrect ? s.right : '', isWrongPick ? s.wrong : ''].join(' ');
          return (
            <li key={alt.letter}>
              <button type='button' className={cls} aria-pressed={selected === i} disabled={locked} onClick={() => onSelect(i)}>
                <span className={s.bubble} aria-hidden='true'>
                  {alt.letter}
                  {keyboard && !locked && <span className={s.key}>{i + 1}</span>}
                </span>
                <span className={s.text}>
                  <span className='sr-only'>Alternativa {alt.letter}: </span>
                  {alt.text}
                  {alt.image && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                    <img src={alt.image} alt={`Imagem da alternativa ${alt.letter}`} loading='lazy' />
                  )}
                </span>
                {isCorrect && (
                  <>
                    <PenCircle />
                    <span className={s.note} aria-hidden='true'>{selected === i ? 'isso!' : 'era essa'}</span>
                  </>
                )}
                {isWrongPick && <PenStrike />}
              </button>
            </li>
          );
        })}
      </ol>

      <p className='sr-only' aria-live='polite'>
        {reveal ? (isRight ? 'Resposta certa.' : `Resposta errada. A certa é a ${question.alternatives[question.correct].letter}.`) : ''}
      </p>

      {reveal && question.explanation && (
        <div className={s.explain}>
          <strong>Por quê</strong>
          {question.explanation}
        </div>
      )}
      {keyboard && !locked && <p className={s.keys}>Atalhos: teclas 1 a 5 ou A a E para marcar.</p>}
    </article>
  );
}
