import type { ReactNode } from 'react';
import type { BadgeId } from './data';
import { Figure, INK, Line, PAPER, Shape } from './rig';
import { SPECS } from './specs';
import type { CharacterId, CharacterState, Pose } from './types';
import s from './cast.module.css';

const RED = '#c5141b';
const COLOURS = ['#ffcb05', '#56b4ee', '#b9bdc0', '#5fc46c'];

interface Scene {
  who: CharacterId;
  state: CharacterState;
  pose?: Partial<Pose>;
  /** Placement of the whole scene on the sticker. */
  at: [number, number, number];
  behind?: (shut: boolean) => ReactNode;
  /** In the character's hands, in torso space. */
  prop?: ReactNode;
  front?: (shut: boolean) => ReactNode;
}

const SHUT = { lid: 1, low: 0.55 } as const;

function Extra({ who, state, pose, shut, at }: { who: CharacterId; state: CharacterState; pose?: Partial<Pose>; shut: boolean; at: string }) {
  const spec = SPECS[who];
  return (
    <g transform={at}>
      <Figure spec={spec} state={state} pose={{ ...spec.poses[state], show: [], ...pose, ...(shut ? SHUT : {}) }} prop={<g />} />
    </g>
  );
}

const SCENES: Record<BadgeId, Scene> = {
  // The whole booklet, hugged.
  'primeira-prova': {
    who: 'lapis',
    state: 'right',
    at: [94, 182, 0.92],
    pose: {
      hands: [
        { x: -22, y: -20 },
        { x: 40, y: -26 },
      ],
      lean: -6,
    },
    prop: (
      <g transform='translate(10 -16) rotate(9)'>
        <Shape d='M-32-26L33-27 34 27-31 28Z' fill='#ffcb05' line={4.5}>
          <Line d='M-22-28V30' w={3} />
          <Line d='M-12-13H24M-12-4H14' w={5} />
        </Shape>
        <circle cx='17' cy='13' r='7' fill={INK} />
      </g>
    ),
  },
  // Seven bubbles, all filled, on one strip.
  'semana-inteira': {
    who: 'clipe',
    state: 'right',
    at: [100, 186, 0.9],
    pose: {
      hands: [
        { x: -66, y: -25 },
        { x: 68, y: -31 },
      ],
      feet: [{ x: -16 }, { x: 18 }],
      lean: 0,
      y: 0,
      parts: { tail: 'rotate(-60deg)' },
    },
    prop: (
      <g transform='translate(1 -28) rotate(-3)'>
        <Shape d='M-76-15C-40-11 40-19 77-14L76 14C40 10-40 19-77 14Z' fill={PAPER} line={4.5} />
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <circle key={i} cx={-46.5 + i * 15.5} cy='0' r='6' fill={INK} />
        ))}
      </g>
    ),
  },
  // Standing on the mistake, half rubbed out.
  virada: {
    who: 'borracha',
    state: 'right',
    at: [94, 164, 0.96],
    pose: { show: [] },
    front: () => (
      <g transform='translate(0 6)'>
        <Shape d='M-84-6L80-10 88 14-78 19Z' fill={PAPER} line={4.5}>
          <Line d='M-66 4H-46M-58-3L-54 13' w={5} c='#cfcfc9' />
          <Line d='M36-4L56 12M57-5L35 13' w={6} c={RED} />
          <Line d='M-30 6C-18-4-12 14 0 4 8-3 14 10 24 3' w={7} c='#e9c3bd' />
        </Shape>
      </g>
    ),
  },
  // The smallest of the class on top of the hardest robot.
  'venceu-nanquim': {
    who: 'giz',
    state: 'winner',
    at: [100, 102, 0.92],
    pose: {
      hands: [
        { x: -40, y: -52, shape: 'open' },
        { x: 42, y: -52, shape: 'open' },
      ],
      feet: [{ x: -14 }, { x: 15 }],
      lean: 0,
    },
    prop: <g />,
    behind: shut => (
      <Extra
        who='nanquim'
        state='wrong'
        shut={shut}
        at='translate(0 88) scale(.76)'
        pose={{
          hands: [
            { x: -46, y: -4, shape: 'open' },
            { x: 48, y: -4, shape: 'open' },
          ],
          lean: 0,
          sx: 1.08,
          look: [0, -0.9],
          lid: 0.2,
          parts: { antenna: 'scale(1.25, .32)' },
        }}
      />
    ),
  },
  // Ten turns of the pencil in one unbroken curl.
  'dez-seguidas': {
    who: 'apontador',
    state: 'right',
    at: [94, 176, 0.92],
    pose: { parts: { curl: 'scale(1.05, 1.1)' }, feet: [{ x: -24 }, { x: 24 }], lean: 0 },
    behind: () => (
      <g fill='none' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M44-150C90-164 108-118 78-112 54-110 60-138 82-132 112-122 104-76 76-78 54-82 66-106 86-98 110-86 98-44 72-50 54-56 68-76 84-68 100-56 88-24 66-30' stroke={INK} strokeWidth='15' />
        <path d='M44-150C90-164 108-118 78-112 54-110 60-138 82-132 112-122 104-76 76-78 54-82 66-106 86-98 110-86 98-44 72-50 54-56 68-76 84-68 100-56 88-24 66-30' stroke='#f7dfb0' strokeWidth='7' />
      </g>
    ),
  },
  // The line that mattered, marked.
  'leu-a-explicacao': {
    who: 'marca-texto',
    state: 'thinking',
    at: [100, 178, 0.96],
    pose: {
      hands: [
        { x: -40, y: -14 },
        { x: 44, y: -12 },
      ],
      lean: 0,
      x: 0,
      look: [0.1, 1],
      lid: 0.25,
      parts: { cap: 'rotate(-6deg)' },
    },
    prop: (
      <g transform='translate(1 -6)'>
        <Shape d='M0-20C-14-27-34-27-47-23V18C-34 14-14 14 0 21 14 14 34 14 47 18V-23C34-27 14-27 0-20Z' fill={PAPER} line={4.5}>
          <Line d='M8-5C18-9 30-9 40-7' w={9} c='#d3f531' />
          <Line d='M-40-11C-30-13-18-13-8-9M-40-2C-30-4-18-4-8 0M-40 7C-30 5-18 5-8 9M8-6C18-10 30-10 40-8M8 6C18 2 30 2 40 4' w={3} />
          <Line d='M0-20V21' w={4} />
        </Shape>
      </g>
    ),
  },
  // One booklet of each colour, stuck to the same pair of hands.
  'quatro-areas': {
    who: 'cola',
    state: 'idle',
    at: [100, 184, 0.92],
    pose: {
      hands: [
        { x: -46, y: -14 },
        { x: 47, y: -14 },
      ],
      mouth: 'smile',
      look: [0.2, 0.9],
    },
    prop: (
      <g transform='translate(0 8)'>
        {COLOURS.map((c, i) => (
          <g key={c} transform={`translate(${(i - 1.5) * 24} ${Math.abs(i - 1.5) * 5 - 6}) rotate(${(i - 1.5) * 13})`}>
            <Shape d='M-15-26H15V20H-15Z' fill={c} line={4.5} />
            <Line d='M-8-15H8M-8-8H3' w={3.5} />
          </g>
        ))}
      </g>
    ),
  },
  // Pencils down with the hand still on its way to the top.
  'no-tempo': {
    who: 'regua',
    state: 'right',
    at: [70, 184, 0.94],
    pose: {
      hands: [
        { x: -21, y: -28 },
        { x: 42, y: -48 },
      ],
    },
    prop: (
      <g transform='translate(66 -56)'>
        <Shape d='M-6-44H6V-32H-6Z' fill='#e23f2e' line={4.5} />
        <Shape d='M23-34L31-27 24-20 17-27Z' fill='#e23f2e' line={4} />
        <circle r='33' fill={PAPER} stroke={INK} strokeWidth='6' />
        <path d='M0 0V-24A24 24 0 1 1-13-20Z' fill='#5fc46c' />
        <Line d='M0 0V-20M0 0L-12-19' w={5} />
        <Line d='M0-27V-26M27 0H26M0 27V26M-27 0H-26' w={4} />
      </g>
    ),
  },
  // Lights on, coffee in, eyes at half.
  'antes-da-aula': {
    who: 'grafite',
    state: 'waiting',
    at: [98, 184, 0.93],
    pose: {
      hands: [
        { x: -14, y: -12 },
        { x: 26, y: -10 },
      ],
      lean: 0,
      x: 0,
      lid: 0.62,
      look: [0.1, 0.7],
      feet: [{ x: -18 }, { x: 18 }],
    },
    prop: (
      <g transform='translate(4 -10)'>
        <path d='M17-12C34-16 34 12 15 9' fill='none' stroke={INK} strokeWidth='5' />
        <Shape d='M-22-21H20L17 17C17 20 14 21 11 21H-13C-17 21-19 19-19 16Z' fill='#e23f2e' line={4.5}>
          <path d='M-30-24H30V-13H-30Z' fill={PAPER} />
        </Shape>
        <Line d='M36-26C31-32 41-36 36-43M50-22C45-28 55-32 50-39' w={4} />
      </g>
    ),
  },
  // Too many people for one sticker.
  'turma-junta': {
    who: 'borracha',
    state: 'winner',
    at: [102, 178, 0.78],
    pose: {
      hands: [
        { x: -74, y: -62, shape: 'open' },
        { x: 60, y: -20 },
      ],
      lean: 0,
    },
    prop: <g />,
    behind: shut => (
      <>
        <Extra who='lapis' state='idle' shut={shut} at='translate(-52 -14) rotate(-6)' pose={{ look: [1, 0.2], mouth: 'smile' }} />
        <Extra who='cola' state='right' shut={shut} at='translate(26 -36)' pose={{ look: [-0.8, 0.5], low: 0.3 }} />
      </>
    ),
    front: shut => <Extra who='giz' state='right' shut={shut} at='translate(78 6)' pose={{ root: {}, look: [-1, -0.3] }} />,
  },
};

function Drawing({ id, shut }: { id: BadgeId; shut: boolean }) {
  const { who, state, pose, behind, prop, front } = SCENES[id];
  const spec = SPECS[who];
  return (
    <>
      {behind?.(shut)}
      <Figure spec={spec} state={state} pose={{ ...spec.poses[state], ...pose, ...(shut ? SHUT : {}) }} prop={prop} />
      {front?.(shut)}
    </>
  );
}

export interface BadgeProps {
  id: BadgeId;
  /** Not earned yet: grey, dashed edge, eyes shut. */
  locked?: boolean;
  /** Side of the square, in pixels. */
  size?: number;
  /** Gives the drawing a name for screen readers. Without it, the drawing is decoration. */
  label?: string;
  className?: string;
}

/** A die-cut sticker. The white edge is the drawing itself, printed again all in outline. */
export function Badge({ id, locked = false, size = 120, label, className = '' }: BadgeProps) {
  const [x, y, scale] = SCENES[id].at;
  const place = `translate(${x} ${y}) scale(${scale})`;
  const drawing = <Drawing id={id} shut={locked} />;
  return (
    <svg
      viewBox='0 0 200 200'
      width={size}
      height={size}
      className={`${s.svg} ${locked ? s.locked : ''} ${className}`}
      data-badge={id}
      data-locked={locked}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <g className={locked ? s.stitch : s.drop} transform={place}>
        {drawing}
      </g>
      <g className={s.cut} transform={place}>
        {drawing}
      </g>
      <g transform={place}>{drawing}</g>
    </svg>
  );
}

/** The same sticker at the size of a pin: only the face of whoever is on it. */
export function WornBadge({ id }: { id: BadgeId }) {
  const { who, state, pose } = SCENES[id];
  const spec = SPECS[who];
  const zoom = 50 / spec.crop.r;
  const place = `rotate(-8) scale(${zoom}) translate(${-spec.crop.x} ${-spec.crop.y})`;
  const face = <Figure spec={spec} state={state} pose={{ ...spec.poses[state], ...pose, root: {} }} portrait />;
  return (
    <>
      <g className={s.edge} transform={place}>
        {face}
      </g>
      <g className={s.cut} transform={place}>
        {face}
      </g>
      <g transform={place}>{face}</g>
    </>
  );
}
