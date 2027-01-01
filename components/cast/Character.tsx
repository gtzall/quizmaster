'use client';

import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { BadgeArt } from './Badge';
import type { BadgeId } from './data';
import { watch } from './gaze';
import { toCharacter, type CharacterId, type CharacterState, type Look } from './types';
import s from './cast.module.css';

/** Below this the face is too small to act: one flat picture, no layers. */
const STILL_UNDER = 48;
/** The pictures are this much wider than the box, so hats, ears and whiskers reach over it. */
const WIDER = 1.339;

type Face = 'calmo' | 'fecha' | 'bem' | 'mal';
const FACE: Record<CharacterState, Face> = {
  idle: 'calmo',
  thinking: 'calmo',
  waiting: 'calmo',
  right: 'bem',
  winner: 'bem',
  wrong: 'mal',
  asleep: 'fecha',
  shy: 'fecha',
};

const at = (id: CharacterId, layer: string) => `/turma/p2/${id}-${layer}.webp`;

export interface CharacterProps {
  id: CharacterId;
  /** Left out for someone who only looks around: then the glad and the sad face are never downloaded. */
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
 * One bust, painted beforehand and served in layers: the white edge of the head, the body, the eyes, and a head
 * with its eye sockets open. The eyes slide under the head, so the lids and the glasses always cover them right.
 */
export const Character = memo(function Character({ id: asked, state: told, size = 120, look, follow = false, worn, label, still, className = '' }: CharacterProps) {
  // The ranking cache can hold a character that is gone.
  const id = toCharacter(asked);
  const state = told ?? 'idle';
  const ref = useRef<HTMLSpanElement>(null);
  const flat = still ?? (typeof size === 'number' && size < STILL_UNDER);
  const face = FACE[state];
  /** Faces asked for so far, and those that have arrived. The calm one stays until the next is here. */
  const [awake, setAwake] = useState(false);
  const [here, setHere] = useState<Record<string, true>>({});

  useEffect(() => (flat ? undefined : watch(ref.current!, follow)), [flat, follow]);
  // The other faces come once the page is quiet, before anyone needs them.
  useEffect(() => {
    if (flat) return;
    const t = window.setTimeout(() => setAwake(true), 1800);
    return () => window.clearTimeout(t);
  }, [flat]);

  const first = useRef(state);
  useEffect(() => {
    if (first.current === state) return;
    first.current = state;
    react(ref.current!, state);
  }, [state]);

  const style = { width: size, ...(look ? { '--lx': look.x, '--ly': look.y } : {}) } as CSSProperties;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  /* eslint-disable @next/next/no-img-element -- pictures of our own, already in the two sizes they are needed */
  if (flat)
    return (
      <span className={`${s.c} ${className}`} style={style} {...a11y}>
        <img src={at(id, 'mini')} alt='' width={190} height={195} decoding='async' />
      </span>
    );

  const sizes = typeof size === 'number' ? `${Math.round(size * WIDER)}px` : 'auto, 240px';
  const layer = (name: string, extra: React.ImgHTMLAttributes<HTMLImageElement> = {}) => (
    <img key={`${id}-${name}`} loading='lazy' decoding='async' sizes={sizes} srcSet={`${at(id, `${name}-s`)} 320w, ${at(id, `${name}-g`)} 760w`} src={at(id, `${name}-s`)} alt='' width={320} height={329} {...extra} />
  );
  const faces: Face[] = awake ? (told ? ['calmo', 'fecha', 'bem', 'mal'] : ['calmo', 'fecha']) : face === 'calmo' ? ['calmo'] : ['calmo', face];
  const shown = here[`${id}-${face}`] ? face : 'calmo';
  return (
    <span ref={ref} className={`${s.c} ${className}`} style={style} data-state={state} data-who={id} data-face={shown} {...a11y}>
      <span className={s.head}>{layer('borda')}</span>
      <span className={s.body}>{layer('corpo')}</span>
      <span className={s.head}>
        <span className={s.eyes}>{layer('olhos')}</span>
        {faces.map(f =>
          layer(`cab-${f}`, {
            'data-f': f,
            // A picture the browser already had may be complete before React listens.
            ref: (el: HTMLImageElement | null) => {
              if (el?.complete && el.naturalWidth && !here[`${id}-${f}`]) setHere(h => (h[`${id}-${f}`] ? h : { ...h, [`${id}-${f}`]: true }));
            },
            onLoad: () => setHere(h => (h[`${id}-${f}`] ? h : { ...h, [`${id}-${f}`]: true })),
          } as React.ImgHTMLAttributes<HTMLImageElement>)
        )}
      </span>
      {worn && (
        <span className={s.worn}>
          <BadgeArt id={worn} />
        </span>
      )}
    </span>
  );
  /* eslint-enable @next/next/no-img-element */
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
