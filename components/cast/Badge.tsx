import { memo, useId, type CSSProperties } from 'react';
import { badgeById, type BadgeId } from './data';
import { luzSvg, medalhaSvg } from './medalha';
import s from './cast.module.css';
import m from './medalha.module.css';

/** Kept while nothing about it changes: the drawing is long to write. */
export const BadgeArt = memo(function BadgeArt({ id, locked, viva }: { id: BadgeId; locked?: boolean; viva?: boolean }) {
  const uid = `b${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <>
      <svg viewBox='-12 -12 224 224' className={s.patch} dangerouslySetInnerHTML={{ __html: `<g>${medalhaSvg(id, uid, locked, viva)}</g>` }} />
      {viva && <svg viewBox='-12 -12 224 224' className={m.luz} dangerouslySetInnerHTML={{ __html: `<g>${luzSvg(id, uid)}</g>` }} />}
    </>
  );
});

/** A medal in its own material. A locked one is the same drawing in grey, asleep. */
export function Badge({ id, size = 64, locked = false, nova = false, viva = nova, label }: { id: BadgeId; size?: number | string; locked?: boolean; /** Just won: it is made in front of you, the way its material is made. */ nova?: boolean; /** The light moves over it. */ viva?: boolean; label?: string }) {
  return (
    <span className={`${s.badge} ${m.badge}`} data-locked={locked} data-forja={nova ? badgeById(id)!.material : undefined} style={{ width: size } as CSSProperties} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <BadgeArt id={id} locked={locked} viva={viva} />
    </span>
  );
}
