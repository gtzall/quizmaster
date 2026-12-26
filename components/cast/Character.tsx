'use client';

import { memo, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { BadgeArt } from './Badge';
import type { BadgeId } from './data';
import { watch } from './gaze';
import { artOf, DRAWINGS } from './art';
import { kit } from './kit';
import { toCharacter, type CharacterId, type CharacterState, type Look } from './types';
import s from './cast.module.css';

const BOX = '0 0 240 260';
/** Below this the face is too small to act: one flat drawing, no layers. */
const STILL_UNDER = 48;

/** The white die-cut edge and the soft shadow, made from the silhouette. White and the sharp edge come from one matrix: a flood cut by a transfer curve is another shader to build, in the middle of a change of pose. */
const cutFilter = (id: string, merge: boolean) =>
  `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 14 -.6" result="w"/><feDropShadow in="w" dx="0" dy="5" stdDeviation="5" flood-color="#1b1430" flood-opacity=".2" result="s"/>${merge ? '<feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge>' : ''}</filter>`;

const safe = (id: string) => `c${id.replace(/[^a-z0-9]/gi, '')}`;

const never = () => () => undefined;
/**
 * What the server drew is already in the page and React does not touch it while it wakes up. Drawing it
 * again only to throw it away was most of the first long task, so the drawing is made only when it changes.
 */
function useDrawn(id: string) {
  const waking = useSyncExternalStore(never, () => false, () => typeof window !== 'undefined');
  const [kept, setKept] = useState(waking ? id : null);
  // Once replaced it is gone, even if the same character comes back.
  if (kept !== null && kept !== id) setKept(null);
  return kept === id;
}

export interface CharacterProps {
  id: CharacterId;
  state?: CharacterState;
  /** Width in px, or any CSS length. */
  size?: number | string;
  look?: Look;
  /** Eyes on the pointer. */
  follow?: boolean;
  worn?: BadgeId | null;
  /** Read out by screen readers. Without it the drawing is decoration. */
  label?: string;
  still?: boolean;
  className?: string;
}

/**
 * One bust. Four layers: the edge of the head, the edge of the shoulders, the
 * shoulders and the head, so a movement is two layers the compositor slides,
 * and the costly edge is painted once.
 */
export const Character = memo(function Character({ id: asked, state = 'idle', size = 120, look, follow = false, worn, label, still, className = '' }: CharacterProps) {
  // The ranking cache can hold a character that is gone.
  const id = toCharacter(asked);
  const uid = safe(useId());
  const ref = useRef<HTMLSpanElement>(null);
  const flat = still ?? (typeof size === 'number' && size < STILL_UNDER);
  const draw = DRAWINGS[id];
  const drawn = useDrawn(`${id} ${flat}`);
  const html = (make: () => string) => ({ __html: drawn ? '' : make() });

  useEffect(() => (flat ? undefined : watch(ref.current!, follow)), [flat, follow]);

  const first = useRef(state);
  useEffect(() => {
    if (first.current === state) return;
    first.current = state;
    react(ref.current!, state);
  }, [state]);

  const style = { width: size, ...(look ? { '--lx': look.x, '--ly': look.y } : {}) } as CSSProperties;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  if (flat)
    return (
      <span className={`${s.c} ${className}`} style={style} {...a11y}>
        <svg viewBox={BOX} suppressHydrationWarning dangerouslySetInnerHTML={html(() => `${cutFilter(`${uid}f`, true)}<g filter="url(#${uid}f)">${artOf(id, uid)}</g>`)} />
      </span>
    );

  const edge = drawn ? null : draw(kit(`${uid}e`, true));
  const art = drawn ? null : draw(kit(uid, false));
  return (
    <span ref={ref} className={`${s.c} ${className}`} style={style} data-state={state} data-who={id} {...a11y}>
      <svg viewBox={BOX} className={s.head} suppressHydrationWarning dangerouslySetInnerHTML={html(() => `${cutFilter(`${uid}h`, false)}<g filter="url(#${uid}h)">${edge!.head}</g>`)} />
      <svg viewBox={BOX} className={s.body} suppressHydrationWarning dangerouslySetInnerHTML={html(() => `${cutFilter(`${uid}b`, false)}<g filter="url(#${uid}b)">${edge!.body}</g>`)} />
      <svg viewBox={BOX} className={s.body} suppressHydrationWarning dangerouslySetInnerHTML={html(() => art!.body)} />
      <svg viewBox={BOX} className={s.head} suppressHydrationWarning dangerouslySetInnerHTML={html(() => art!.head)} />
      {worn && (
        <span className={s.worn}>
          <BadgeArt id={worn} />
        </span>
      )}
    </span>
  );
});

/** The jolt of a new state, on top of the pose it is blending into. A second one replaces the first. */
function react(el: HTMLElement, state: CharacterState) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const a of el.getAnimations()) if (a.id === 'jolt') a.cancel();
  const hop = (h: number): Keyframe[] => [
    { transform: 'none', easing: 'cubic-bezier(.4,0,.6,1)' },
    { transform: 'translateY(2.5%) scale(1.05,.94)', offset: 0.18, easing: 'cubic-bezier(.2,.7,.3,1)' },
    { transform: `translateY(-${h}%) scale(.96,1.05)`, offset: 0.46, easing: 'cubic-bezier(.6,0,.8,.4)' },
    { transform: 'translateY(0) scale(1.04,.95)', offset: 0.7, easing: 'ease-out' },
    { transform: 'none' },
  ];
  const moves: Partial<Record<CharacterState, [Keyframe[], KeyframeAnimationOptions]>> = {
    right: [hop(11), { duration: 520 }],
    winner: [hop(17), { duration: 620, iterations: 2 }],
    wrong: [
      [{ transform: 'none' }, { transform: 'translateX(-3.5%) rotate(-1.5deg)' }, { transform: 'translateX(3%) rotate(1.2deg)' }, { transform: 'translateX(-1.5%)' }, { transform: 'none' }],
      { duration: 380, easing: 'ease-out' },
    ],
  };
  const m = moves[state];
  if (m) el.animate(m[0], { id: 'jolt', ...m[1] });
}
