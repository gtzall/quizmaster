'use client';

import { useState } from 'react';
import { Badge, BADGES, CAST, Character, CHARACTER_STATES, ROBOTS, type CharacterState } from '@/components/cast';
import { CORES } from '@/lib/cor';

const ALL = [...CAST, ...ROBOTS];
const cell = (px: number) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, ${px}px)` });

export function Elenco({ view }: { view: string }) {
  const [state, setState] = useState<CharacterState>('idle');
  const [look, setLook] = useState({ x: 0, y: 0 });
  if (view === 'estados')
    return ALL.map(c => (
      <div key={c.id} data-sheet={c.id} style={{ display: 'flex', background: 'var(--cor)', padding: 8, width: 'max-content' }}>
        {CHARACTER_STATES.map(st => (
          <Character key={st} id={c.id} state={st} size={200} />
        ))}
      </div>
    ));
  if (view === 'mini')
    return CORES.map(cor => (
      <div key={cor} data-cor={cor} style={{ background: 'var(--cor)', padding: 12, width: 'max-content' }}>
        {[24, 48].map(size => (
          <div key={size} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            {ALL.map(c => CHARACTER_STATES.map(st => <Character key={c.id + st} id={c.id} state={st} size={size} />))}
          </div>
        ))}
      </div>
    ));
  if (view === 'selos')
    return CORES.map(cor => (
      <div key={cor} data-cor={cor} style={{ background: 'var(--cor)', padding: 12 }}>
        {[false, true].map(locked => (
          <div key={String(locked)} style={{ display: 'flex', gap: 12 }}>
            {BADGES.map(b => (
              <Badge key={b.id} id={b.id} locked={locked} size={180} />
            ))}
          </div>
        ))}
        <div style={{ display: 'flex', gap: 12 }}>
          {BADGES.map(b => (
            <Badge key={b.id} id={b.id} size={48} />
          ))}
          {ALL.map((c, i) => (
            <Character key={c.id} id={c.id} worn={BADGES[i % BADGES.length].id} size={120} />
          ))}
        </div>
      </div>
    ));
  return (
    <div
      className='wrap'
      onPointerMove={e => {
        const r = e.currentTarget.getBoundingClientRect();
        setLook({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 });
      }}
    >
      <h1>Elenco</h1>
      <p>
        {CHARACTER_STATES.map(st => (
          <button key={st} className='btn btn-small' aria-pressed={st === state} onClick={() => setState(st)}>
            {st}
          </button>
        ))}
      </p>
      <div style={cell(220)}>
        {ALL.map(c => (
          <Character key={c.id} id={c.id} state={state} look={state === 'idle' ? look : undefined} size={200} label={c.name} />
        ))}
      </div>
    </div>
  );
}
