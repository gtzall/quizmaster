'use client';

import { useEffect, type ReactNode } from 'react';
import { Character } from '@/components/cast';
import { useLook } from '@/lib/client/look';
import type { Question } from '@/lib/questions/types';
import { AREA_LABEL } from '@/lib/questions/types';
import { Markdown } from './Markdown';
import s from './question.module.css';

/** Room for a text beside its options, when there is a text. */
export const isLong = (q: Question) => q.context.length + q.prompt.length > 260 || q.context.includes('![');

export const metaOf = (q: Question) => (q.source === 'enem' ? `${AREA_LABEL[q.area]}, ENEM ${q.year}` : q.source === 'local' ? `${AREA_LABEL[q.area]}, questão nossa` : q.sourceLabel);

/** The text and the question itself. */
export function Reading({ question: q, index, heading: H = 'h2' }: { question: Question; index: number; heading?: 'h2' | 'h3' }) {
  // Many ENEM items have no separate question line: the text is all there is.
  const asked = q.prompt || (isLong(q) ? '' : q.context);
  const context = asked === q.context ? '' : q.context;
  return (
    <div className={s.reading} lang={q.lang === 'en' ? 'en' : undefined}>
      <H className={s.meta} id={`q-${q.id}`} lang='pt-BR'>
        <span className='sr-only'>Questão {index + 1}. </span>
        {metaOf(q)}
      </H>
      {context && <Markdown text={context} className={s.context} />}
      {asked && (
        <div className={s.prompt} data-size={asked.length > 150 || context.length > 260 ? 'text' : 'title'}>
          <Markdown text={asked} />
        </div>
      )}
    </div>
  );
}

/** Options of a word or two go in a grid. */
export const isShort = (q: Question) => q.alternatives.every(a => !a.image && a.text.length <= 16);

const KEYS = ['1', '2', '3', '4', '5'];

export function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  // Radios and checkboxes take no letters, so the shortcuts still work there.
  if (target instanceof HTMLInputElement) return !['radio', 'checkbox'].includes(target.type);
  return target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface OptionsProps {
  question: Question;
  selected: number | null;
  /** Show the right answer and mark the choice. */
  reveal: boolean;
  onSelect: (choice: number) => void;
  disabled?: boolean;
  /** The option under the pointer or the focus, for whoever is watching. */
  onPoint?: (choice: number | null) => void;
  /** Listen to keys 1 to 5 and A to E. */
  keyboard?: boolean;
  /** Your character stands on the option you took. */
  marker?: boolean;
  /** Something small on an option, such as the rival. */
  extra?: (choice: number) => ReactNode;
}

export function Options({ question: q, selected, reveal, onSelect, disabled = false, onPoint, keyboard = true, marker = true, extra }: OptionsProps) {
  const look = useLook();
  const locked = disabled || reveal;
  const n = q.alternatives.length;

  useEffect(() => {
    if (!keyboard || locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('dialog[open]')) return;
      const i = Math.max(KEYS.indexOf(e.key), e.key.length === 1 ? 'abcde'.indexOf(e.key.toLowerCase()) : -1);
      if (i < 0 || i >= n) return;
      e.preventDefault();
      onSelect(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, locked, n, onSelect]);

  const short = isShort(q);
  return (
    <>
      <ol className={s.options} data-short={short} data-odd={n % 2 === 1} aria-label='Alternativas' lang={q.lang === 'en' ? 'en' : undefined}>
        {q.alternatives.map((alt, i) => {
          const right = reveal && i === q.correct;
          const wrong = reveal && i === selected && i !== q.correct;
          return (
            <li key={alt.letter}>
              <button
                type='button'
                className={s.option}
                data-is={right ? 'right' : wrong ? 'wrong' : reveal ? 'rest' : undefined}
                aria-pressed={selected === i}
                aria-disabled={locked}
                onClick={() => !locked && onSelect(i)}
                onPointerEnter={onPoint && (() => onPoint(i))}
                onPointerLeave={onPoint && (() => onPoint(null))}
                onFocus={onPoint && (() => onPoint(i))}
              >
                <i aria-hidden='true'>{alt.letter}</i>
                <span className={s.text}>
                  <span className='sr-only' lang='pt-BR'>
                    Alternativa {alt.letter}
                    {right ? ', a certa' : wrong ? ', a que você marcou' : ''}:{' '}
                  </span>
                  {alt.text}
                  {alt.image && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                    <img src={alt.image} alt={`Imagem da alternativa ${alt.letter}`} loading='lazy' />
                  )}
                </span>
                {marker && selected === i && (
                  <span className={s.marker}>
                    <Character id={look} size={38} />
                  </span>
                )}
                {extra?.(i)}
              </button>
            </li>
          );
        })}
      </ol>
      <p className='sr-only' aria-live='polite'>
        {reveal ? (selected === q.correct ? 'Resposta certa.' : `${selected === null ? '' : 'Resposta errada. '}A certa é a ${q.alternatives[q.correct]?.letter}.`) : ''}
      </p>
    </>
  );
}
