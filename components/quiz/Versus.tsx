import { Character, type CharacterId, type CharacterState } from '@/components/cast';
import { paint } from '@/lib/client/cast';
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

/** Two people over their own colours, looking at each other. `small` is the strip on top of a duel. */
export function Versus({ sides, small = false }: { sides: [Side, Side]; small?: boolean }) {
  return (
    <div className={s.vs} data-small={small}>
      {sides.map((p, i) => (
        <div key={i} className={s.side} style={paint(p.look)}>
          <div className={s.who}>
            <Character id={p.look} size='100%' state={p.state ?? 'idle'} look={{ x: i ? -0.9 : 0.9, y: 0 }} />
          </div>
          <span className={s.name} data-you={p.you}>
            {p.name}
            {p.robot && <small> robô</small>}
          </span>
          <b data-digits={String(p.score ?? '').length}>
            {p.score === null ? '' : <Rolling value={p.score} />}
            {p.score !== null && <span className='sr-only'>{p.score}</span>}
          </b>
        </div>
      ))}
    </div>
  );
}
