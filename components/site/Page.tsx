import type { ReactNode } from 'react';

/** Page frame: a big title, one grey line under it, and the content. */
export function Page({ title, lead, narrow = false, children }: { title: ReactNode; lead?: ReactNode; narrow?: boolean; children: ReactNode }) {
  return (
    <div className={`wrap page ${narrow ? 'narrow' : ''}`}>
      <header className='head'>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </header>
      {children}
    </div>
  );
}
