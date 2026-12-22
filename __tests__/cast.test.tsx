import { renderToStaticMarkup } from 'react-dom/server';
import { Badge, BADGE_IDS, BADGES, CAST, CAST_IDS, Character, CHARACTER_STATES, ROBOT_IDS, ROBOTS } from '@/components/cast';
import { reach, unwrap } from '@/components/cast/ik';

const rad = (deg: number) => (deg * Math.PI) / 180;

test('every id has its entry, in order', () => {
  expect(CAST.map(c => c.id)).toEqual([...CAST_IDS]);
  expect(ROBOTS.map(c => c.id)).toEqual([...ROBOT_IDS]);
  expect(BADGES.map(b => b.id)).toEqual([...BADGE_IDS]);
});

test('every character draws in every state, large and small, without a broken number', () => {
  for (const id of [...CAST_IDS, ...ROBOT_IDS])
    for (const state of CHARACTER_STATES)
      for (const size of [24, 200]) {
        const svg = renderToStaticMarkup(<Character id={id} state={state} size={size} worn='virada' />);
        expect(svg).toContain(`data-state="${state}"`);
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      }
});

test('drawings are decoration unless they get a label', () => {
  expect(renderToStaticMarkup(<Character id='giz' />)).toContain('aria-hidden="true"');
  const named = renderToStaticMarkup(<Badge id='virada' label='Virada' />);
  expect(named).toContain('role="img" aria-label="Virada"');
  expect(named).not.toContain('aria-hidden');
});

test('locked and earned badges both draw', () => {
  for (const id of BADGE_IDS)
    for (const locked of [true, false]) expect(renderToStaticMarkup(<Badge id={id} locked={locked} />)).not.toMatch(/NaN|undefined/);
});

test('a look outside the range or broken stays inside the eye', () => {
  expect(renderToStaticMarkup(<Character id='cola' look={{ x: 9, y: NaN }} />)).toBe(renderToStaticMarkup(<Character id='cola' look={{ x: 1, y: 0 }} />));
});

test('the arm reaches its target, whichever way it bends', () => {
  for (const bend of [1, -1] as const) {
    const [a, b] = reach(12, -20, 22, 21, bend);
    const x = -Math.sin(rad(a)) * 22 - Math.sin(rad(a + b)) * 21;
    const y = Math.cos(rad(a)) * 22 + Math.cos(rad(a + b)) * 21;
    expect(x).toBeCloseTo(12, 1);
    expect(y).toBeCloseTo(-20, 1);
  }
  // Out of reach: stretched towards it, not NaN.
  expect(reach(500, 0, 22, 21, 1).every(Number.isFinite)).toBe(true);
  expect(unwrap(-170, 1)).toBe(190);
});
