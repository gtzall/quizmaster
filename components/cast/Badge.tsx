import { useId, type CSSProperties } from 'react';
import { badgeById, type BadgeId, type PatchShape } from './data';
import { artOf } from './art';
import s from './cast.module.css';

const PATCH: Record<PatchShape, string> = {
  flor: 'M100 8c14 0 18 14 28 17s24-4 33 6 2 24 6 33 19 16 19 36-15 22-19 32 4 24-6 33-24 2-33 6-14 19-28 19-18-15-28-19-24 4-33-6-2-24-6-33-19-12-19-32 15-22 19-36-4-23 6-33 23-3 33-6 14-17 28-17z',
  gota: 'M100 6c26 30 74 62 74 112 0 46-34 74-74 74s-74-28-74-74C26 68 74 36 100 6z',
  escudo: 'M24 28c26 4 52-4 76-20 24 16 50 24 76 20 6 74-12 134-76 164C36 162 18 102 24 28z',
  arco: 'M20 186V96c0-50 34-84 80-84s80 34 80 84v90c0 6-4 10-10 10H30c-6 0-10-4-10-10z',
  pedra: 'M60 14h80c10 0 16 4 20 12l28 62c4 8 4 16 0 24l-28 62c-4 8-10 12-20 12H60c-10 0-16-4-20-12L12 112c-4-8-4-16 0-24l28-62c4-8 10-12 20-12z',
};
const inner = (scale: number) => `translate(100 100) scale(${scale}) translate(-100 -100)`;

/** The patch as SVG text, also used to save it as a picture. */
export function patchSvg(id: BadgeId, uid: string, locked = false): string {
  const b = badgeById(id)!;
  const d = PATCH[b.shape];
  return (
    `<filter id="${uid}f" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feComponentTransfer result="a"><feFuncA type="linear" slope="14" intercept="-.6"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="a" operator="in" result="w"/><feDropShadow in="w" dx="0" dy="5" stdDeviation="5" flood-color="#1b1430" flood-opacity=".2" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<g filter="url(#${uid}f)"><path d="${d}" fill="${b.colour}"/><path d="${d}" transform="${inner(0.88)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4.500" stroke-dasharray="13 9" stroke-linecap="round"/>` +
    `<clipPath id="${uid}k"><path transform="${inner(0.84)}" d="${d}"/></clipPath><g clip-path="url(#${uid}k)"><g transform="translate(20 30) scale(.67)">${artOf(b.who, uid, locked ? 'asleep' : 'rest')}</g></g></g>`
  );
}

export function BadgeArt({ id, locked }: { id: BadgeId; locked?: boolean }) {
  const uid = `b${useId().replace(/[^a-z0-9]/gi, '')}`;
  return <svg viewBox='-12 -12 224 224' className={s.patch} dangerouslySetInnerHTML={{ __html: patchSvg(id, uid, locked) }} />;
}

/** A stitched patch. A locked one is the same drawing in grey, asleep. */
export function Badge({ id, size = 64, locked = false, label }: { id: BadgeId; size?: number | string; locked?: boolean; label?: string }) {
  return (
    <span className={s.badge} data-locked={locked} style={{ width: size } as CSSProperties} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <BadgeArt id={id} locked={locked} />
    </span>
  );
}
