import { renderToStaticMarkup } from 'react-dom/server';
import { artOf, Badge, BADGE_IDS, BADGES, CAST, CAST_IDS, Character, CHARACTER_STATES, ROBOT_IDS, ROBOTS, toCast } from '@/components/cast';

const all = [...CAST_IDS, ...ROBOT_IDS];

test('every id has its entry, in order', () => {
  expect(CAST.map(c => c.id)).toEqual([...CAST_IDS]);
  expect(ROBOTS.map(c => c.id)).toEqual([...ROBOT_IDS]);
  expect(BADGES.map(b => b.id)).toEqual([...BADGE_IDS]);
});

test('every character draws in every state, large and small, without a broken number', () => {
  for (const id of all)
    for (const state of CHARACTER_STATES)
      for (const size of [24, 200]) {
        const svg = renderToStaticMarkup(<Character id={id} state={state} size={size} worn='virada' />);
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        if (size === 200) expect(svg).toContain(`data-state="${state}"`);
      }
});

test('two of the same on a page never share an id', () => {
  const html = renderToStaticMarkup(
    <>
      {all.map(id => (
        <span key={id}>
          <Character id={id} size={200} />
          <Character id={id} size={30} />
        </span>
      ))}
      {BADGE_IDS.map(id => (
        <Badge key={id} id={id} locked />
      ))}
    </>
  );
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [, used] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(used);
});

test('a still drawing has one mouth and open eyes', () => {
  for (const id of all) expect(artOf(id, 'x')).not.toMatch(/data-p="(mouth|lid)"/);
});

test('drawings are decoration unless they get a label', () => {
  expect(renderToStaticMarkup(<Character id='nerd' />)).toContain('aria-hidden="true"');
  const named = renderToStaticMarkup(<Badge id='virada' label='Virada' />);
  expect(named).toContain('role="img" aria-label="Virada"');
});

test('a character that no longer exists becomes the default one', () => {
  expect(toCast('borracha')).toBe('bruxa');
  expect(toCast('pombo')).toBe('pombo');
});
