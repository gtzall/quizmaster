import type { ReactNode } from 'react';
import { Character, type CharacterId, type CharacterState } from '@/components/cast';
import s from './lost.module.css';

/** Pages with nothing on them: one of the class explains why and says where to go. */
export function Lost({ who, state, title, children, actions, alert = false, heading: H = 'h1' }: { who: CharacterId; state: CharacterState; title: string; children: ReactNode; actions?: ReactNode; alert?: boolean; heading?: 'h1' | 'h2' }) {
  return (
    <div className={s.lost} data-inside={H === 'h2' || undefined} role={alert ? 'alert' : undefined}>
      <div className={s.who}>
        <Character id={who} state={state} size='100%' follow={state !== 'asleep'} />
      </div>
      <div className={s.card}>
        <H>{title}</H>
        <p>{children}</p>
        {actions && <div className='row'>{actions}</div>}
      </div>
    </div>
  );
}
