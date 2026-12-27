import type { CSSProperties } from 'react';
import { Character, type CharacterId, type CharacterState } from '@/components/cast';
import { Rolling } from './Rolling';
import s from './versus.module.css';

export interface Side {
  look: CharacterId;
  name: string;
  /** Null while nobody played. */
  score: number | null;
  state?: CharacterState;
  you?: boolean;
  robot?: boolean;
}

/** The court: two people looking at each other and the board between them. `small` is the strip on top of a duel. */
export function Versus({ sides, small = false, titulo, pe }: { sides: [Side, Side]; small?: boolean; /** Written on the board, over and under the numbers. */ titulo?: string; pe?: string }) {
  const placar = (p: Side) => (
    <b data-digits={String(p.score ?? 0).length}>
      {p.score === null ? <span aria-hidden='true'>-</span> : <Rolling value={p.score} />}
      {p.score !== null && <span className='sr-only'>{p.score}</span>}
    </b>
  );
  const [a, b] = sides;
  const digits = Math.max(...sides.map(p => String(p.score ?? 0).length));
  return (
    <div className={s.vs} data-small={small} style={{ '--n': digits } as CSSProperties}>
      {!small && (
        <svg className={s.arcos} viewBox='0 0 1440 520' preserveAspectRatio='none' aria-hidden='true'>
          <path d='M-80 520V330Q720 -190 1520 330V520Z' fill='#2430f0' />
          {[0, 1, 2].map(i => (
            <path key={i} d={`M-80 ${372 + i * 52}Q720 ${-128 + i * 62} 1520 ${372 + i * 52}`} pathLength={1} fill='none' stroke='#fff' strokeWidth={13} />
          ))}
        </svg>
      )}
      {sides.map((p, i) => (
        <div key={i} className={s.side}>
          <div className={s.who} key={p.look}>
            <Character id={p.look} size='100%' state={p.state ?? 'idle'} look={{ x: i ? -0.9 : 0.9, y: 0.1 }} />
          </div>
          <span className={s.name} data-you={p.you}>
            {p.name}
            {p.robot && <small> robô</small>}
          </span>
        </div>
      ))}
      <div className={s.board}>
        {titulo && <small className={s.top}>{titulo}</small>}
        <div>
          {placar(a)}
          <i aria-hidden='true' />
          {placar(b)}
        </div>
        {pe && <small className={s.foot}>{pe}</small>}
      </div>
    </div>
  );
}
