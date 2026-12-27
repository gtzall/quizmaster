import { memo, type CSSProperties } from 'react';
import type { BadgeId } from './data';
import s from './cast.module.css';
import m from './medalha.module.css';

/** The picture of a medal. A locked one is the same medal split in two, grey and asleep. */
export const badgeSrc = (id: BadgeId, part: string) => `/medalhas/p1/${id}-${part}.webp`;

/* eslint-disable @next/next/no-img-element -- pictures of our own, already in the two sizes they are needed */
export const BadgeArt = memo(function BadgeArt({ id, locked, viva, nova }: { id: BadgeId; locked?: boolean; viva?: boolean; nova?: boolean }) {
  const k = locked ? 'falta' : 'ganha';
  return (
    <>
      {nova && ['esq', 'dir', 'coisa'].map(p => <img key={p} className={m.parte} data-parte={p} src={badgeSrc(id, p)} alt='' width={560} height={560} />)}
      <img className={s.patch} data-inteira src={badgeSrc(id, `${k}-s`)} srcSet={`${badgeSrc(id, `${k}-s`)} 190w, ${badgeSrc(id, `${k}-g`)} 560w`} sizes='auto, 120px' loading='lazy' decoding='async' alt='' width={190} height={190} />
      {viva && !locked && (
        <span className={m.luz} style={{ '--m': `url(${badgeSrc(id, 'ganha-g')})` } as CSSProperties}>
          <i data-p='luz' />
        </span>
      )}
    </>
  );
});
/* eslint-enable @next/next/no-img-element */

export function Badge({ id, size = 64, locked = false, nova = false, viva = nova, label }: { id: BadgeId; size?: number | string; locked?: boolean; /** Just won: the two halves lock in front of you and the thing you did pops up. */ nova?: boolean; /** The light moves over it. */ viva?: boolean; label?: string }) {
  return (
    <span className={`${s.badge} ${m.badge}`} data-locked={locked} data-nova={nova || undefined} style={{ width: size } as CSSProperties} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <BadgeArt id={id} locked={locked} viva={viva} nova={nova} />
    </span>
  );
}
