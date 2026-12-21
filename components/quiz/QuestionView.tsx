'use client';

import { useEffect } from 'react';
import type { Question } from '@/lib/questions/types';
import { Bubble } from './Bubble';
import { Markdown } from './Markdown';
import { PenCircle, PenStrike } from './PenMarks';
import s from './question.module.css';

interface Props {
  question: Question;
  index: number;
  total?: number;
  selected: number | null;
  /** Show the right answer and mark the choice. */
  reveal: boolean;
  onSelect: (choice: number) => void;
  disabled?: boolean;
  /** The alternative under the pointer or the focus, for whoever is watching. */
  onPoint?: (choice: number | null) => void;
  /** Listen to keys 1 to 5 and A to E. */
  keyboard?: boolean;
  headingLevel?: 'h2' | 'h3';
}

const KEYS = ['1', '2', '3', '4', '5'];

export function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  // Radios and checkboxes take no letters, so the shortcuts still work there.
  if (target instanceof HTMLInputElement)
    return !['radio', 'checkbox'].includes(target.type);
  return (
    target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName)
  );
}

export function QuestionView({
  question,
  index,
  total,
  selected,
  reveal,
  onSelect,
  disabled = false,
  onPoint,
  keyboard = true,
  headingLevel = 'h2',
}: Props) {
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
    <article
      className={s.question}
      lang={question.lang === 'en' ? 'en' : undefined}
      aria-labelledby={`q-${question.id}`}
    >
      <div className={s.head} lang='pt-BR'>
        <Heading id={`q-${question.id}`} className={s.count}>
          Questão {index + 1}
          {total !== undefined && <span> de {total}</span>}
        </Heading>
        <span className={s.source}>{question.sourceLabel}</span>
      </div>

      <div className={s.columns}>
        <div className={s.reading}>
          {question.context && (
            <Markdown text={question.context} className={s.context} />
          )}
          {question.prompt && (
            <div
              className={s.prompt}
              data-short={question.prompt.length <= 220}
            >
              <Markdown text={question.prompt} />
            </div>
          )}
        </div>
        <div className={s.answers}>
          <ol className={s.list} aria-label='Alternativas'>
            {question.alternatives.map((alt, i) => {
              const isCorrect = reveal && i === question.correct;
              const isWrongPick =
                reveal && i === selected && i !== question.correct;
              return (
                <li key={alt.letter}>
                  <button
                    type='button'
                    className={`${s.option} ${isCorrect ? s.right : ''} ${isWrongPick ? s.wrong : ''}`}
                    aria-pressed={selected === i}
                    disabled={locked}
                    onClick={() => onSelect(i)}
                    onPointerEnter={onPoint && (() => onPoint(i))}
                    onPointerLeave={onPoint && (() => onPoint(null))}
                    onFocus={onPoint && (() => onPoint(i))}
                  >
                    <span className={s.spot}>
                      <Bubble letter={alt.letter} on={selected === i} />
                      {isCorrect && <PenCircle />}
                    </span>
                    <span className={s.text}>
                      <span className='sr-only'>
                        Alternativa {alt.letter}:{' '}
                      </span>
                      {alt.text && (
                        <span className={s.marked}>
                          {alt.text}
                          {isWrongPick && <PenStrike />}
                        </span>
                      )}
                      {alt.image && (
                        // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                        <img
                          src={alt.image}
                          alt={`Imagem da alternativa ${alt.letter}`}
                          loading='lazy'
                        />
                      )}
                      {isCorrect && (
                        <span
                          className={s.note}
                          lang='pt-BR'
                          aria-hidden='true'
                        >
                          {selected === i ? 'isso!' : 'era essa'}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <p className='sr-only' aria-live='polite' lang='pt-BR'>
            {reveal
              ? isRight
                ? 'Resposta certa.'
                : `Resposta errada. A certa é a ${question.alternatives[question.correct].letter}.`
              : ''}
          </p>

          {reveal && question.explanation && (
            <div className={s.explain}>
              <strong>Por quê</strong>
              {question.explanation}
            </div>
          )}
          {keyboard && !locked && (
            <p className={s.keys} lang='pt-BR'>
              Pelo teclado: A a E, ou 1 a 5.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
