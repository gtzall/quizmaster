import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync } from 'node:fs';
import { Badge, BADGE_IDS, BADGES, CAST, CAST_IDS, Character, CHARACTER_STATES, ROBOT_IDS, ROBOTS, toCast } from '@/components/cast';
import { Patas } from '@/components/faixa/Faixa';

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

test('every picture that can be asked for is in the site', () => {
  const html = renderToStaticMarkup(
    <>
      {all.flatMap(id => CHARACTER_STATES.map(st => <Character key={id + st} id={id} state={st} size={200} />))}
      {all.map(id => (
        <Character key={id} id={id} size={30} />
      ))}
      {BADGE_IDS.flatMap(id => [<Badge key={id} id={id} nova />, <Badge key={`${id}x`} id={id} locked />])}
      {all.map(id => (
        <Patas key={id} id={id} />
      ))}
    </>
  );
  const files = new Set([...html.matchAll(/\/(?:turma|medalhas)\/[\w/-]+\.(?:webp)/g)].map(m => m[0]));
  expect(files.size).toBeGreaterThan(200);
  expect([...files].filter(f => !existsSync(`public${f}`))).toEqual([]);
  expect(all.filter(id => !existsSync(`assets/capa/${id}.png`) || !existsSync(`assets/onibus/${id}.webp`))).toEqual([]);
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
