import { makeSpec } from './poses';
import { INK, Line, PAPER, Shape } from './rig';

/* Régua: never in a hurry, never out of line. */
export const regua = makeSpec(
  {
    shoulder: { x: 20, y: -58 },
    arm: [27, 26],
    leg: 23,
    hip: 9,
    limb: 6,
    foot: 0.9,
    hand: 0.88,
    eyes: [
      { x: -12, y: -106, rx: 13.5, ry: 15 },
      { x: 14, y: -106, rx: 13.5, ry: 15 },
    ],
    mouth: { x: 1, y: -80, w: 7 },
    lidColour: '#d79a3f',
    brow: { dy: 6, w: 10, weight: 5 },
    badge: { x: -2, y: -30, r: 13 },
    crop: { x: 0, y: -122, r: 58 },
    body: () => (
      <>
        <Shape d='M-22-2L-23-147C-23-152-21-154-16-154L18-155C22-155 24-153 24-148L23-2C23 1 21 2 18 2L-17 2C-20 2-22 1-22-2Z' fill='#f7c46c'>
          <path d='M12-170V10H40V-170Z' fill='#ffe2a6' />
          <path d='M-40 10V-10L40-14V10Z' fill={INK} opacity='.14' />
          <Line d='M26-139H12M26-129H17M26-119H17M26-79H17M26-69H12M26-59H17M26-49H17M26-39H12M26-29H17M26-19H17' w={3} fine />
          <Line d='M-16-60V-12' w={4} c='#ffe2a6' fine />
        </Shape>
        <circle cx='0' cy='-140' r='6' fill={INK} />
      </>
    ),
  },
  {
    // At attention.
    idle: {
      hands: [
        { x: -23, y: -7 },
        { x: 23, y: -7 },
      ],
      feet: [{ x: -12 }, { x: 12 }],
      lean: 0,
      x: 0,
      lid: 0.34,
      mouth: 'flat',
      look: [-0.9, 0.3],
    },
    thinking: { lean: -3, x: -2 },
    // One measured thumb.
    right: {
      hands: [
        { x: -21, y: -28 },
        { x: 42, y: -76, shape: 'thumb' },
      ],
      feet: [{ x: -11 }, { x: 13 }],
      lean: 0,
      x: 0,
      y: -1,
      brow: [-7, 0],
    },
    wrong: {
      skew: -17,
      lean: 6,
      hands: [
        { x: -14, y: -8, bend: -1, shape: 'open' },
        { x: 26, y: -8, bend: -1, shape: 'open' },
      ],
    },
    waiting: { lean: 0, x: 0 },
    asleep: {
      root: { x: 84, y: -25, rot: -90 },
      hands: [
        { x: -23, y: -7 },
        { x: 23, y: -7 },
      ],
      feet: [{ x: -11 }, { x: 11 }],
      x: 0,
      y: 0,
      lean: 0,
      sx: 1,
      sy: 1,
    },
    winner: {
      hands: [
        { x: -21, y: -28 },
        { x: 42, y: -90 },
      ],
      lean: 0,
      feet: [{ x: -13 }, { x: 13 }],
    },
  }
);

/* Cola: soft, round, gets attached. */
export const cola = makeSpec(
  {
    shoulder: { x: 43, y: -52 },
    arm: [21, 21],
    leg: 24,
    hip: 20,
    limb: 8.5,
    foot: 1.05,
    hand: 1.05,
    eyes: [
      { x: -17, y: -66, rx: 15.5, ry: 18 },
      { x: 18, y: -66, rx: 15.5, ry: 18 },
    ],
    mouth: { x: 1, y: -37, w: 8 },
    lidColour: '#d9e4e4',
    brow: { dy: 6, w: 8, weight: 4.5 },
    badge: { x: 30, y: -13, r: 14 },
    crop: { x: 0, y: -88, r: 70 },
    back: part =>
      part(
        'nozzle',
        [0, -100],
        <>
          <Shape d='M-14-108L-6-139C-4-146 5-146 7-139L15-108Z' fill='#e23f2e'>
            <path d='M4-150L20-100H4Z' fill={INK} opacity='.18' />
          </Shape>
          <Shape d='M-21-94L-20-108C-20-111-18-112-15-112L15-112C18-112 20-111 20-108L21-94Z' fill='#e23f2e'>
            <Line d='M-11-112V-94M-3-112V-94M5-112V-94M13-112V-94' w={3} fine />
          </Shape>
        </>
      ),
    body: () => (
      <Shape d='M-36 2C-45 2-48-3-48-11L-49-62C-49-82-37-91-21-95-19-99 19-99 21-95 37-91 49-82 49-62L48-11C48-3 45 2 36 2Z' fill='#ffffff'>
        <path d='M-60-28C-30-21 30-21 60-28V10H-60Z' fill='#12a08f' stroke={INK} strokeWidth='4' />
        <path d='M34-100C42-70 40-20 30 10H60V-100Z' fill={INK} opacity='.13' />
        <Line d='M-40-60C-40-74-34-81-27-84' w={4} c='#c9d3d4' fine />
        <Line d='M-30-8C-24-16-18-1-12-8-6-15 0-1 6-8' w={4} c={PAPER} fine />
      </Shape>
    ),
    front: (part, extra) => (
      <>
        {extra(
          'drip',
          part(
            'drip',
            [0, -140],
            <Shape d='M-6-141C-3-147 5-147 8-141 11-131 12-121 9-114 6-108-1-109-1-116-1-124-3-131-6-141Z' fill={PAPER} line={4} />
          )
        )}
        {extra(
          'bubble',
          part(
            'bubble',
            [0, -143],
            <>
              <circle cx='0' cy='-157' r='14' fill={PAPER} stroke={INK} strokeWidth='4' />
              <Line d='M-7-159C-6-163-4-165-1-166' w={3} c='#b9bdc0' />
            </>
          )
        )}
      </>
    ),
  },
  {
    idle: {
      hands: [
        { x: -14, y: -22 },
        { x: 16, y: -22 },
      ],
      lean: 0,
      x: 0,
      look: [-0.8, 0.2],
      mouth: 'smile',
      lid: 0.08,
    },
    thinking: { parts: { nozzle: 'rotate(-12deg)' } },
    // A hug, open for whoever is near.
    right: {
      hands: [
        { x: -78, y: -76, shape: 'open' },
        { x: 78, y: -76, shape: 'open' },
      ],
      parts: { nozzle: 'translateY(-4px) scale(1.05, 1.14)' },
      sx: 0.95,
      sy: 1.07,
    },
    wrong: {
      parts: { nozzle: 'rotate(26deg)', drip: 'translate(12px, 10px) rotate(8deg) scaleY(1.5)' },
      show: ['drip'],
      sx: 1.1,
      sy: 0.9,
    },
    waiting: { parts: { nozzle: 'rotate(-6deg)' } },
    asleep: { show: ['bubble'], parts: { bubble: 'scale(1)' }, lean: 0 },
    winner: {
      hands: [
        { x: -70, y: -82, shape: 'open' },
        { x: 56, y: -88 },
      ],
      parts: { nozzle: 'translateY(-4px) scale(1.05, 1.14)' },
    },
  }
);

/* Marca-texto: loud, broad, and says everything with the cap. */
export const marcaTexto = makeSpec(
  {
    shoulder: { x: 38, y: -42 },
    arm: [22, 21],
    leg: 26,
    hip: 19,
    limb: 8.5,
    foot: 1.1,
    hand: 1.05,
    eyes: [
      { x: -17, y: -56, rx: 16, ry: 18 },
      { x: 18, y: -56, rx: 16, ry: 18 },
    ],
    mouth: { x: 1, y: -28, w: 9 },
    lidColour: '#a9cc18',
    brow: null,
    badge: { x: 22, y: -14, r: 13 },
    crop: { x: 0, y: -90, r: 68 },
    ground: () => <path d='M-74-4L66-7 78 5-68 9Z' fill='#d3f531' />,
    back: () => (
      <>
        <Shape d='M-13-92L-12-108 13-119 13-92Z' fill='#b6db1c' />
        <Shape d='M-24-76L-21-95C-20-98-19-99-16-99L16-99C19-99 20-98 21-95L24-76Z' fill='#3a3b3d' />
      </>
    ),
    body: () => (
      <Shape d='M-33 2C-38 2-40 0-40-5L-43-74C-43-80-41-82-35-82L35-82C41-82 43-80 43-74L40-5C40 0 38 2 33 2Z' fill='#d3f531'>
        <path d='M26-90L22 10H60V-90Z' fill={INK} opacity='.15' />
        <path d='M-60 10V-12H60V10Z' fill='#3a3b3d' />
        <Line d='M-34-70L-32-22' w={5} c='#f4ffb0' fine />
      </Shape>
    ),
    front: part =>
      part(
        'cap',
        [0, -76],
        <>
          <Shape d='M-46-72L-43-119C-43-125-40-128-34-128L34-128C40-128 43-125 43-119L46-72C46-70 44-69 42-69L-42-69C-44-69-46-70-46-72Z' fill='#3a3b3d'>
            <path d='M26-130L30-60H60V-130Z' fill={INK} opacity='.5' />
            <Line d='M-34-116L-36-84' w={4} c='#85888c' fine />
          </Shape>
          <Shape d='M12-128C12-137 34-137 34-128L35-90C35-85 26-85 26-90L25-120H12Z' fill='#d3f531' line={4} />
        </>
      ),
  },
  {
    idle: { parts: { cap: 'rotate(-5deg) translateY(-1px)' }, lid: 0.2 },
    thinking: {
      parts: { cap: 'translate(5px, -1px) rotate(13deg)' },
      hands: [
        { x: 8, y: -16 },
        { x: 10, y: -13 },
      ],
    },
    // Hats off.
    right: {
      parts: { cap: 'translate(28px, -36px) rotate(24deg)' },
      hands: [
        { x: -44, y: -22 },
        { x: 64, y: -74 },
      ],
    },
    wrong: { parts: { cap: 'translateY(17px) rotate(-7deg)' }, lid: 0.3 },
    waiting: { parts: { cap: 'translateY(9px)' }, lid: 0.35 },
    asleep: { parts: { cap: 'translate(4px, 26px) rotate(6deg)' }, lean: 5 },
    winner: {
      parts: { cap: 'translate(-30px, -34px) rotate(-26deg)' },
      hands: [
        { x: -62, y: -74 },
        { x: 58, y: -74 },
      ],
    },
  }
);

/* Giz: the little one from the blackboard, half used and all nerves. */
export const giz = makeSpec(
  {
    shoulder: { x: 24, y: -28 },
    arm: [17, 17],
    leg: 19,
    hip: 11,
    limb: 7,
    foot: 0.9,
    hand: 0.9,
    eyes: [
      { x: -14, y: -46, rx: 15.5, ry: 19 },
      { x: 16, y: -45, rx: 15.5, ry: 19 },
    ],
    mouth: { x: 1, y: -17, w: 6 },
    lidColour: '#9ccbe8',
    brow: { dy: 5, w: 7, weight: 4.5 },
    badge: { x: 0, y: -9, r: 12 },
    crop: { x: 1, y: -54, r: 52 },
    ground: extra => (
      <>
        <path d='M-48 4C-54-3-44-9-38-5-34-12-24-9-24-3L30-2C34-8 42-6 43-1 50-3 54 2 49 4Z' fill='#dff1fb' stroke={INK} strokeWidth='3.5' strokeLinejoin='round' />
        {extra('piece', <path d='M38 2L36-9 47-13 55-4 52 3Z' fill='#bfe2f6' stroke={INK} strokeWidth='4' strokeLinejoin='round' />)}
      </>
    ),
    body: () => (
      <Shape d='M-27-3L-28-64C-27-70-22-67-18-72L-9-70-2-78 6-73 14-79 22-74 28-75 28-3C18 4-17 4-27-3Z' fill='#bfe2f6'>
        <path d='M-30-65L-18-68-9-65-2-72 6-67 14-73 30-68V-90H-30Z' fill='#eef8fd' />
        <path d='M14-90V10H40V-90Z' fill={INK} opacity='.13' />
        <Line d='M-20-14L-20-14M-14-6L-14-6M20-20L20-20M12-5L12-5M-21-27L-21-27M22-9L22-9' w={4} c='#7fb6d8' fine />
      </Shape>
    ),
  },
  {
    // Holds its own hands and hopes.
    idle: {
      hands: [
        { x: -3, y: -8 },
        { x: 5, y: -8 },
      ],
      feet: [{ x: -10 }, { x: 12 }],
      lean: 0,
      x: 0,
      lid: 0,
      look: [0.8, -0.35],
      mouth: 'flat',
      brow: [-2, -14],
    },
    thinking: {
      hands: [
        { x: -4, y: -8 },
        { x: 8, y: -7 },
      ],
    },
    right: {
      root: { y: -16 },
      hands: [
        { x: -43, y: -54, shape: 'open' },
        { x: 45, y: -54, shape: 'open' },
      ],
      feet: [
        { x: -20, y: -4, pitch: -30 },
        { x: 22, y: -4, pitch: -30 },
      ],
      y: -2,
      mouth: 'open',
      lean: 0,
    },
    wrong: {
      hands: [
        { x: -29, y: -56, shape: 'open' },
        { x: 31, y: -56, shape: 'open' },
      ],
      show: ['piece'],
      lid: 0.12,
      lean: -4,
    },
    waiting: { lid: 0.2, brow: [-1, -10] },
    asleep: {
      root: { x: 48, y: -30, rot: -90 },
      hands: [
        { x: -30, y: -2 },
        { x: 14, y: -12 },
      ],
      feet: [{ x: -12 }, { x: 11 }],
      x: 0,
      y: 0,
      lean: 0,
      sx: 1,
      sy: 1,
    },
    winner: {
      hands: [
        { x: -40, y: -52, shape: 'open' },
        { x: 38, y: -56 },
      ],
      mouth: 'open',
    },
  }
);
