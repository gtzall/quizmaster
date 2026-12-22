import { makeSpec } from './poses';
import { INK, Line, Shape } from './rig';

/* Borracha: the two-colour one from every pencil case. Low, wide, worn at the
   corner. It has seen every mistake there is and thinks nothing of yours. */
export const borracha = makeSpec(
  {
    shoulder: { x: 56, y: -40 },
    arm: [27, 25],
    leg: 26,
    hip: 27,
    limb: 9,
    foot: 1.15,
    hand: 1.1,
    eyes: [
      { x: -4, y: -57, rx: 15.5, ry: 18 },
      { x: 28, y: -56, rx: 15.5, ry: 18 },
    ],
    mouth: { x: 13, y: -29, w: 9 },
    lidColour: '#c93a25',
    brow: null,
    badge: { x: -40, y: -26, r: 21 },
    crop: { x: 3, y: -68, r: 66 },
    ground: extra => (
      <>
        <g fill='#e9573f' stroke={INK} strokeWidth='3' strokeLinejoin='round'>
          <path d='M56 3C54-3 60-5 64-3 69-6 73-1 70 3Z' />
          <path d='M77 4C77 0 82-1 84 2L83 4Z' fill='#8a8f94' />
        </g>
        {extra(
          'crumbs',
          <g fill='#e9573f' stroke={INK} strokeWidth='3' strokeLinejoin='round'>
            <path d='M-82 3C-84-4-77-7-73-4-67-6-64 0-68 3Z' />
            <path d='M-60 4C-60-1-54-2-52 2L-53 4Z' />
          </g>
        )}
      </>
    ),
    body: () => (
      <Shape d='M-50 2C-60 2-64-3-62-12L-51-73C-49-81-45-84-36-84L20-85C37-85 45-79 51-68 58-58 63-51 62-42L57-7C56 0 53 2 45 2Z' fill='#e9573f'>
        <path d='M-90 10L-34 10-18-95-90-95Z' fill='#2f63ad' />
        <path d='M-90 10V-13C-40-9 20-11 90-15V10Z' fill={INK} opacity='.16' />
        <path d='M33-90C40-76 48-60 70-46V-95Z' fill='#6d6a68' opacity='.55' />
        <Line d='M36-79L43-70M44-73L52-58M53-62L58-50' w={3} fine />
        <Line d='M-33 4L-18-86' w={4.5} />
        <Line d='M-47-64L-52-36' w={5} c='#8fb4e6' fine />
        <Line d='M-8-77H16' w={5} c='#ffa28d' fine />
      </Shape>
    ),
  },
  {
    // Shrugs: a mistake is only work.
    wrong: {
      hands: [
        { x: -88, y: -58, shape: 'open', turn: 125 },
        { x: 90, y: -58, shape: 'open', turn: 125 },
      ],
      y: 4,
      lean: -4,
      sx: 1.04,
      sy: 0.94,
      lid: 0.4,
      tilt: -10,
      look: [0.9, 0.2],
      mouth: 'flat',
      show: ['crumbs'],
    },
    right: { show: ['crumbs'] },
    waiting: {
      hands: [
        { x: -58, y: -14 },
        { x: 57, y: -14 },
      ],
      lean: -3,
    },
    asleep: { lean: 0, sx: 1.05, sy: 0.93, spread: 14 },
    winner: {
      hands: [
        { x: -56, y: -22 },
        { x: 72, y: -84 },
      ],
    },
  }
);

/* Apontador: a stubborn little block. The blade is the fringe, the shavings are
   the hairdo, and they come from the green pencil next door. */
export const apontador = makeSpec(
  {
    shoulder: { x: 40, y: -36 },
    arm: [27, 25],
    leg: 27,
    hip: 22,
    limb: 8.5,
    foot: 1.05,
    hand: 1.05,
    eyes: [
      { x: -17, y: -47, rx: 15, ry: 16, pupil: 0.42 },
      { x: 17, y: -47, rx: 15, ry: 16, pupil: 0.42 },
    ],
    mouth: { x: 1, y: -24, w: 9 },
    lidColour: '#d96a12',
    brow: null,
    badge: { x: 32, y: -14, r: 19 },
    crop: { x: 1, y: -87, r: 75 },
    back: part =>
      part(
        'curl',
        [4, -78],
        <>
          <Shape d='M4-76C-24-78-50-92-47-101-44-107-36-104-37-109-42-117-34-126-26-121-24-131-13-137-7-129-3-139 11-141 15-131 23-138 35-133 34-123 43-126 51-117 46-109 53-106 54-97 47-95 40-86 22-78 4-76Z' fill='#178055'>
            <path d='M4-60C-20-70-40-85-41-97-38-104-30-103-30-107-33-114-27-119-22-114-19-123-10-128-4-121 0-130 10-131 13-123 20-129 29-125 28-117 36-119 42-113 39-106 45-103 44-97 40-94 34-84 22-70 4-60Z' fill='#f7dfb0' />
            <Line d='M0-84C-12-92-22-98-31-101M2-84C-5-98-11-107-17-113M6-84C6-98 6-108 7-117M9-84C15-96 20-104 25-111M12-84C22-92 30-98 38-101' w={3} fine />
          </Shape>
          <Line d='M46-96C58-92 64-82 55-76 48-73 45-81 52-83' w={4} fine />
        </>
      ),
    body: () => (
      <Shape d='M-43 2C-50 2-52-2-51-9L-49-18C-39-34-39-50-49-65L-51-74C-52-81-50-84-43-84L43-85C50-85 52-81 51-74L49-66C39-50 39-34 49-18L51-9C52-2 50 2 43 2Z' fill='#ff8d2e'>
        <path d='M-60 10V-9C-20-5 20-6 60-10V10Z' fill={INK} opacity='.16' />
        <path d='M-60-90H60V-74L-60-70Z' fill='#ffb067' />
        <Line d='M-46-27L-36-29M-43-36L-34-37M-43-46L-34-46M-46-55L-36-54M46-27L36-29M43-36L34-37M43-46L34-46M46-55L36-54' w={3.5} fine />
      </Shape>
    ),
    front: part =>
      part(
        'blade',
        [0, -69],
        <>
          <Shape d='M-43-77L40-83 43-65-40-58Z' fill='#e4e9ec'>
            <path d='M-50-54L-50-64 50-72 50-54Z' fill='#aeb7bd' />
          </Shape>
          <circle cx='1' cy='-70' r='8' fill='#c8d0d5' stroke={INK} strokeWidth='4' />
          <Line d='M-3-67L5-73' w={3.5} />
        </>
      ),
  },
  {
    // Arms crossed before anyone asked.
    idle: {
      hands: [
        { x: 17, y: -13 },
        { x: -16, y: -8 },
      ],
      feet: [{ x: -26 }, { x: 26 }],
      lean: 0,
      x: 0,
      lid: 0.22,
      look: [-0.95, 0.1],
      mouth: 'flat',
    },
    thinking: { parts: { curl: 'rotate(-14deg)', blade: 'rotate(-4deg)' } },
    right: {
      hands: [
        { x: -62, y: -76 },
        { x: 64, y: -76 },
      ],
      parts: { curl: 'scale(1.1, 1.22)', blade: 'translateY(-5px) rotate(-3deg)' },
    },
    wrong: { parts: { curl: 'rotate(38deg) scale(.9, .72)', blade: 'translateY(6px) rotate(9deg)' }, lid: 0.3 },
    waiting: {
      hands: [
        { x: -40, y: -16 },
        { x: 40, y: -16 },
      ],
      parts: { blade: 'translateY(5px)' },
      lid: 0.25,
      mouth: 'side',
    },
    asleep: { spread: 10, parts: { curl: 'rotate(12deg) scale(1, .8)', blade: 'translateY(4px)' } },
    winner: {
      hands: [
        { x: -60, y: -72 },
        { x: 66, y: -72 },
      ],
      parts: { curl: 'scale(1.12, 1.24)', blade: 'translateY(-5px)' },
    },
  }
);

/* Lápis: the elegant one, tall and a bit vain about the point. */
export const lapis = makeSpec(
  {
    shoulder: { x: 25, y: -40 },
    arm: [31, 29],
    leg: 30,
    hip: 12,
    limb: 7,
    foot: 0.95,
    hand: 0.95,
    eyes: [
      { x: -14, y: -72, rx: 14.5, ry: 17.5 },
      { x: 15, y: -72, rx: 14.5, ry: 17.5 },
    ],
    mouth: { x: 2, y: -44, w: 8 },
    lidColour: '#0f6341',
    brow: null,
    badge: { x: 0, y: -21, r: 18 },
    crop: { x: 0, y: -105, r: 64 },
    body: part => (
      <>
        {part(
          'tip',
          [0, -124],
          <Shape d='M-11-119L-4-141C-2-147 3-147 5-141L12-119C5-116-4-116-11-119Z' fill='#3b3d40'>
            <Line d='M-1-139L-4-125' w={3} c='#8a8f94' fine />
          </Shape>
        )}
        <Shape d='M-28-97L-10-122C-4-119 5-119 11-122L29-97 27 0C14 5-14 5-27 0Z' fill='#f6d9a6'>
          <path d='M12-125L34-90 16-90 6-120Z' fill='#dcb476' />
          <path d='M-34-92C-27-104-17-104-10-93-3-104 9-104 14-93 19-103 27-103 34-93V10H-34Z' fill='#178055' stroke={INK} strokeWidth='4' />
          <path d='M-34-92C-27-104-17-104-10-93V10H-34Z' fill='#33a273' />
          <path d='M14-93C19-103 27-103 34-93V10H14Z' fill='#0f6341' />
          <path d='M-34-16C-10-10 10-10 34-16V-9C10-3-10-3-34-9Z' fill='#ffcb05' />
          <Line d='M-10-93V10M14-93V10' w={2.5} fine />
        </Shape>
      </>
    ),
  },
  {
    idle: { lean: -5, x: 3, feet: [{ x: -13 }, { x: 22 }], look: [0.95, -0.1] },
    thinking: {
      hands: [
        { x: 8, y: -14 },
        { x: 13, y: -31, shape: 'point' },
      ],
      lean: -8,
    },
    right: {
      hands: [
        { x: -27, y: -18 },
        { x: 52, y: -88, shape: 'point' },
      ],
      lean: 5,
    },
    // The point, of all things.
    wrong: { parts: { tip: 'translate(17px, 6px) rotate(118deg)' }, lean: 9 },
    // Leans on nothing at all, ankles crossed.
    waiting: {
      hands: [
        { x: -60, y: -46 },
        { x: 25, y: -18 },
      ],
      lean: -13,
      x: 4,
      feet: [{ x: 16 }, { x: 34 }],
    },
    // Falls over like any pencil on a desk.
    asleep: {
      root: { x: 88, y: -29, rot: -90 },
      hands: [
        { x: -6, y: -30, bend: -1 },
        { x: 8, y: -22 },
      ],
      feet: [
        { x: -13, pitch: 75 },
        { x: 13, pitch: 35 },
      ],
      x: 0,
      y: -2,
      lean: 0,
      sx: 1,
      sy: 1,
    },
    winner: {
      hands: [
        { x: -25, y: -18 },
        { x: 60, y: -82 },
      ],
      lean: -7,
    },
  }
);

/* Clipe: one long wire, and the free end does what it feels. */
function Wire({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill='none' stroke={INK} strokeWidth='21' strokeLinecap='round' strokeLinejoin='round' />
      <path d={d} fill='none' stroke='#7c62d6' strokeWidth='11.5' strokeLinecap='round' strokeLinejoin='round' />
    </>
  );
}

export const clipe = makeSpec(
  {
    shoulder: { x: 30, y: -40 },
    arm: [29, 27],
    leg: 28,
    hip: 13,
    limb: 7.5,
    foot: 1,
    hand: 1,
    eyes: [
      { x: -17, y: -86, rx: 17, ry: 19 },
      { x: 18, y: -84, rx: 14, ry: 16 },
    ],
    mouth: { x: -7, y: -37, w: 8 },
    lidColour: '#5e45b4',
    brow: null,
    badge: { x: -6, y: -24, r: 18 },
    crop: { x: 0, y: -98, r: 76 },
    body: part => (
      <>
        {part('tail', [33, -108], <Wire d='M33-108V-52' />)}
        <Wire d='M-15-46V-99C-15-119 17-119 17-99V-25C17 3-31 3-31-25V-107C-31-149 33-149 33-107' />
        <Line d='M-33-104C-33-122-20-134-6-137' w={3} c='#c3b5f5' fine />
      </>
    ),
  },
  {
    idle: { lean: 5, x: -3 },
    thinking: { skew: -7, lean: -3, parts: { tail: 'rotate(-28deg)' } },
    right: {
      hands: [
        { x: -58, y: -82 },
        { x: 60, y: -66 },
      ],
      parts: { tail: 'rotate(-172deg) scaleY(.7)' },
      sy: 1.08,
      sx: 0.94,
    },
    // Bent out of shape, as happens to all of them.
    wrong: { parts: { tail: 'rotate(-66deg)' }, skew: 12, lean: 6 },
    waiting: { skew: 5 },
    asleep: {
      hands: [
        { x: -7, y: -13 },
        { x: 9, y: -10 },
      ],
      lean: 14,
      skew: 8,
      spread: 6,
      parts: { tail: 'rotate(-20deg)' },
    },
    winner: {
      hands: [
        { x: -31, y: -14 },
        { x: 62, y: -78 },
      ],
      parts: { tail: 'rotate(-172deg) scaleY(.7)' },
    },
  }
);
