'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { WornBadge } from './Badge';
import type { BadgeId } from './data';
import { Figure, GROUND } from './rig';
import { SPECS } from './specs';
import type { CharacterId, CharacterState, Look } from './types';
import s from './cast.module.css';

const LOOKS = { left: [-1, 0.05], right: [1, 0.05], up: [0, -1], down: [0, 1], center: [0, 0] } as const;

const clamp = (n: number) => Math.min(1, Math.max(-1, Number.isFinite(n) ? n : 0));
const toVector = (look: Look): [number, number] => (typeof look === 'string' ? [...LOOKS[look]] : [clamp(look.x), clamp(look.y)]);

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The squash of each arrival, from the feet up. The first frame is always where the body is now. */
const JOLT: Record<CharacterState, string[]> = {
  idle: ['scale(1.03, .96)'],
  thinking: ['scale(1.03, .96)'],
  waiting: ['scale(1.03, .96)'],
  right: ['scale(1.14, .82)', 'translateY(-13px) scale(.93, 1.1)', 'scale(1.05, .95)'],
  winner: ['scale(1.16, .78)', 'translateY(-15px) scale(.91, 1.13)', 'scale(1.06, .94)'],
  wrong: ['scale(.96, 1.05)', 'scale(1.1, .87)'],
  asleep: ['scale(.97, 1.04)', 'scale(1.08, .9)'],
};

/** Below this many pixels only the body and the face are drawn, larger. */
const PORTRAIT_UNDER = 56;

export interface CharacterProps {
  id: CharacterId;
  state?: CharacterState;
  /** Points the eyes at something. Without it, each state looks where it wants to. */
  look?: Look;
  /** Side of the square, in pixels. */
  size?: number;
  /** A badge glued on the body. */
  worn?: BadgeId;
  /** Gives the drawing a name for screen readers. Without it, the drawing is decoration. */
  label?: string;
  className?: string;
}

/** Someone from the class, or one of the three robots. Feet on the bottom edge, 187 parts out of 200. */
export function Character({ id, state = 'idle', look, size = 120, worn, label, className = '' }: CharacterProps) {
  const spec = SPECS[id];
  const portrait = size < PORTRAIT_UNDER;
  const jolt = useRef<SVGGElement>(null);
  const previous = useRef(state);

  // An interrupted squash starts again from the shape it had, never from zero.
  useLayoutEffect(() => {
    const el = jolt.current;
    if (previous.current === state || !el) return;
    previous.current = state;
    if (calm()) return;
    const from = getComputedStyle(el).transform;
    for (const running of el.getAnimations()) running.cancel();
    el.animate([{ transform: from }, ...JOLT[state].map(transform => ({ transform })), { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }, [state]);

  // A blink now and then. Timers, so nothing runs between one and the next.
  useEffect(() => {
    if (portrait || state === 'asleep') return;
    let timer = 0;
    const blink = () => {
      if (!document.hidden && !calm()) {
        for (const eye of jolt.current?.querySelectorAll('[data-blink]') ?? []) eye.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], { duration: 150, easing: 'ease-in-out' });
      }
      timer = window.setTimeout(blink, 2600 + Math.random() * 4200);
    };
    timer = window.setTimeout(blink, 1200 + Math.random() * 3000);
    return () => clearTimeout(timer);
  }, [portrait, state]);

  const { crop } = spec;
  const zoom = 100 / crop.r;
  const place = portrait ? `translate(${100 - crop.x * zoom} ${100 - crop.y * zoom}) scale(${zoom})` : `translate(${GROUND.x} ${GROUND.y})`;
  return (
    <svg
      viewBox='0 0 200 200'
      width={size}
      height={size}
      className={`${s.svg} ${portrait ? s.small : ''} ${className}`}
      data-character={id}
      data-state={state}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <g transform={place}>
        <Figure spec={spec} state={state} look={look && toVector(look)} portrait={portrait} worn={worn && !portrait && <WornBadge id={worn} />} shadow jolt={jolt} />
      </g>
    </svg>
  );
}
