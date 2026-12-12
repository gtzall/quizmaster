import type { ReactNode } from 'react';

export interface BookletField {
  label: string;
  value: ReactNode;
  full?: boolean;
}

/** The cover strip of an exam booklet: a title and ruled form fields. */
export function BookletHead({ title, fields }: { title: ReactNode; fields: BookletField[] }) {
  return (
    <header className='booklet-head'>
      <h1>{title}</h1>
      <dl className='booklet-fields'>
        {fields.map(f => (
          <div key={f.label} className={f.full ? 'full' : undefined}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/** Page frame: a narrow booklet column (or wide for exams and lists). */
export function Booklet({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <div className={`booklet${wide ? ' booklet-wide' : ''}`}>{children}</div>;
}
