import { ViewTransition, type ReactNode } from 'react';
import { Bubble } from '@/components/quiz/Bubble';

export interface BookletField {
  label: string;
  value: ReactNode;
  full?: boolean;
}

/**
 * The cover strip of a booklet page: a big title and ruled form fields. `letter`
 * is the alternative picked on the home page; its bubble travels here.
 */
export function BookletHead({ title, letter, long = false, fields = [] }: { title: ReactNode; letter?: string; long?: boolean; fields?: BookletField[] }) {
  return (
    <header className='booklet-head'>
      <div className='booklet-title'>
        {letter && (
          <ViewTransition name={`modo-${letter}`} share='modo' default='none'>
            <Bubble letter={letter} on size='clamp(44px, 7.4vw, 108px)' />
          </ViewTransition>
        )}
        <h1 className={long ? 'long' : undefined}>{title}</h1>
      </div>
      {fields.length > 0 && (
        <dl className='booklet-fields'>
          {fields.map(f => (
            <div key={f.label} className={f.full ? 'full' : undefined}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** Page frame of the booklet. */
export function Booklet({ children }: { children: ReactNode }) {
  return <div className='booklet'>{children}</div>;
}
