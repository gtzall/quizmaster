import { makeSpec } from './poses';
import { INK, Line, PAPER, Shape } from './rig';

/* Rabisco: drawn in a hurry on the back of the notebook. No two lines agree. */
export const rabisco = makeSpec(
  {
    shoulder: { x: 28, y: -34 },
    arm: [28, 26],
    leg: 25,
    hip: 14,
    limb: 6,
    foot: 1,
    hand: 0.95,
    eyes: [
      { x: -19, y: -79, rx: 18, ry: 19 },
      { x: 21, y: -76, rx: 13, ry: 14 },
    ],
    mouth: { x: 2, y: -53, w: 10 },
    lidColour: '#e3e3de',
    brow: { dy: 6, w: 9, weight: 4 },
    badge: { x: 2, y: -18, r: 16 },
    crop: { x: 0, y: -100, r: 66 },
    back: part =>
      part(
        'antenna',
        [6, -102],
        <>
          <Line d='M5-101C10-110-2-113 5-120 11-125 17-119 12-116 6-114 3-124 9-131' w={4.5} />
          <circle cx='11' cy='-136' r='7.5' fill='#e23f2e' stroke={INK} strokeWidth='4.5' />
        </>
      ),
    body: () => (
      <>
        <Shape d='M-24-38C-10-42 12-41 27-37 30-24 27-11 29 1 12 5-9 0-27 3-29-10-24-24-24-38Z' fill={PAPER} line={4}>
          <Line d='M-24-2L-14-34-9-1 1-36 6 0 15-35 20-1 28-28' w={3} c='#8a8f94' fine />
        </Shape>
        <Shape d='M-46-99C-29-106-10-98 9-102 24-105 37-101 47-98 51-81 43-66 48-44 28-37 5-45-14-41-26-38-38-41-49-43-52-61-43-78-46-99Z' fill={PAPER} line={4}>
          <Line d='M22-46L30-58M30-45L43-65M38-45L46-57' w={3} c='#8a8f94' fine />
        </Shape>
        <Line d='M-49-95C-30-101-6-104 12-99 27-99 40-104 50-101M44-97C47-80 48-64 45-41M-45-39C-49-60-48-80-43-102' w={2.5} fine />
      </>
    ),
  },
  {
    idle: { lid: 0.05, look: [0.9, -0.2], lean: 5, parts: { antenna: 'rotate(8deg)' } },
    thinking: { parts: { antenna: 'rotate(-20deg)' }, lid: 0 },
    right: {
      hands: [
        { x: -72, y: -70, shape: 'open' },
        { x: 74, y: -70, shape: 'open' },
      ],
      parts: { antenna: 'scaleY(1.25)' },
      lean: 9,
    },
    wrong: { parts: { antenna: 'rotate(74deg)' }, lean: 10 },
    waiting: { parts: { antenna: 'rotate(14deg)' } },
    asleep: {
      hands: [
        { x: -7, y: -13 },
        { x: 9, y: -10 },
      ],
      parts: { antenna: 'rotate(50deg)' },
      lean: -8,
      spread: 6,
    },
    winner: {
      hands: [
        { x: -28, y: -10 },
        { x: 74, y: -60 },
      ],
      parts: { antenna: 'scaleY(1.25)' },
    },
  }
);

/* Grafite: shaded with the side of the lead. Patient, regular, a little grey. */
export const grafite = makeSpec(
  {
    shoulder: { x: 30, y: -36 },
    arm: [28, 26],
    leg: 24,
    hip: 16,
    limb: 8,
    foot: 1.1,
    hand: 1.05,
    eyes: [
      { x: -20, y: -77, rx: 16, ry: 15, corner: 7 },
      { x: 20, y: -77, rx: 16, ry: 15, corner: 7 },
    ],
    mouth: { x: 0, y: -53, w: 9 },
    lidColour: '#6d7378',
    brow: null,
    badge: { x: 0, y: -19, r: 18 },
    crop: { x: 0, y: -98, r: 66 },
    back: part =>
      part(
        'antenna',
        [0, -100],
        <>
          <Shape d='M-10-98L-9-112H9L10-98Z' fill='#d6dadd' />
          <Shape d='M-4-112V-129L4-133V-112Z' fill='#3b3d40' line={4} />
        </>
      ),
    body: () => (
      <>
        <Shape d='M-24-42H24L33-4C34 0 32 2 28 2H-28C-32 2-34 0-33-4Z' fill='#9aa1a6'>
          <path d='M10-50L16 10H50V-50Z' fill={INK} opacity='.25' />
          <Line d='M-30-8H34' w={3} fine />
        </Shape>
        <Shape d='M-56-82H-45V-62H-56C-59-62-60-64-60-67V-77C-60-80-59-82-56-82Z' fill='#6d7378' line={4} />
        <Shape d='M56-82H45V-62H56C59-62 60-64 60-67V-77C60-80 59-82 56-82Z' fill='#6d7378' line={4} />
        <Shape d='M-36-102H36C45-102 49-98 49-89V-53C49-44 45-40 36-40H-36C-45-40-49-44-49-53V-89C-49-98-45-102-36-102Z' fill='#b9bfc3'>
          <path d='M32-110V-30H60V-110Z' fill={INK} opacity='.22' />
          <Line d='M-46-44L-30-60M-38-42L-22-58M-30-41L-16-55M-48-54L-40-62' w={3} c='#6d7378' fine />
          <Line d='M-40-92H20' w={4} c='#e8ebed' fine />
        </Shape>
      </>
    ),
  },
  {
    idle: {
      lean: 0,
      x: 0,
      hands: [
        { x: -43, y: -4 },
        { x: 43, y: -4 },
      ],
      lid: 0.28,
      look: [0.8, 0],
      mouth: 'flat',
    },
    thinking: { parts: { antenna: 'translateY(6px)' }, lean: -3 },
    right: {
      hands: [
        { x: -31, y: -14 },
        { x: 72, y: -58, shape: 'thumb', turn: 90 },
      ],
      feet: [{ x: -18 }, { x: 18 }],
      lean: 0,
      parts: { antenna: 'translateY(-6px)' },
      mouth: 'side',
    },
    wrong: { parts: { antenna: 'rotate(28deg) translateY(8px)' } },
    asleep: { parts: { antenna: 'translateY(16px)' }, lean: 0, spread: 8 },
    winner: {
      hands: [
        { x: -31, y: -12 },
        { x: 78, y: -58 },
      ],
      parts: { antenna: 'translateY(-6px)' },
    },
  }
);

/* Nanquim: ruler, black ink, no second tries. */
export const nanquim = makeSpec(
  {
    shoulder: { x: 34, y: -40 },
    arm: [29, 28],
    leg: 29,
    hip: 12,
    limb: 7.5,
    foot: 1.05,
    hand: 1,
    keyline: true,
    eyes: [
      { x: -21, y: -76, rx: 17, ry: 12, corner: 2 },
      { x: 21, y: -76, rx: 17, ry: 12, corner: 2 },
    ],
    mouth: { x: 0, y: -54, w: 10 },
    lidColour: '#121211',
    faceLine: PAPER,
    brow: null,
    badge: { x: 42, y: -92, r: 17 },
    crop: { x: 0, y: -98, r: 68 },
    back: part =>
      part(
        'antenna',
        [0, -98],
        <>
          <Shape d='M-34-96L-30-122-26-96Z' fill={INK} />
          <Shape d='M26-96L30-122 34-96Z' fill={INK} />
          <Shape d='M-11-96L-9-120 0-144 9-120 11-96Z' fill={INK} />
          <Line d='M0-136V-116' w={2.5} c={PAPER} fine />
          <circle cx='0' cy='-113' r='3.2' fill={PAPER} />
        </>
      ),
    body: () => (
      <>
        <Shape d='M-39-44H39L16 2H-16Z' fill={INK}>
          <Line d='M-27-37L-10-4' w={3} c='#77777a' fine />
        </Shape>
        <Shape d='M-50-99H50V-42H-50Z' fill={INK}>
          <path d='M-44-93H44V-48H-44Z' fill='none' stroke={PAPER} strokeWidth='2.5' />
        </Shape>
      </>
    ),
  },
  {
    idle: {
      lean: 0,
      x: 0,
      hands: [
        { x: 14, y: -26 },
        { x: -12, y: -20 },
      ],
      lid: 0.3,
      tilt: 11,
      look: [-0.9, 0.1],
      mouth: 'flat',
    },
    thinking: { lid: 0.3, tilt: 8, lean: -2 },
    right: {
      hands: [
        { x: -34, y: -14 },
        { x: 68, y: -84, shape: 'point' },
      ],
      feet: [{ x: -14 }, { x: 16 }],
      lean: 0,
      low: 0.35,
      lid: 0.2,
      tilt: 10,
      mouth: 'side',
    },
    wrong: { parts: { antenna: 'rotate(9deg) scaleY(.8)' }, lid: 0.3, tilt: -16 },
    waiting: { lid: 0.5, tilt: 8 },
    asleep: { lean: 0, spread: 8, parts: { antenna: 'scaleY(.7)' } },
    winner: {
      hands: [
        { x: -36, y: -14 },
        { x: 78, y: -62 },
      ],
      low: 0.4,
      lid: 0.15,
      tilt: 10,
      lean: 0,
    },
  }
);
