import { dueNow, mergeSlips, review, type Slips } from '@/lib/game/review';
import { areaByPlace } from '@/lib/questions/enem';
import { DUEL_POOL } from '@/lib/questions/duel';
import { TOPICS } from '@/lib/questions/topics';
import { topicOf } from '@/lib/questions/topicOf';

const wrong = { id: 'enem-2020-140', area: 'matematica' as const, right: false };
const right = { ...wrong, right: true };

test('a mistake comes back after one, three and seven days, then leaves', () => {
  let s = review({}, [wrong], '2026-12-21').slips;
  expect(dueNow(s, '2026-12-21')).toEqual([]);
  expect(dueNow(s, '2026-12-22')).toEqual([wrong.id]);
  // Right again on the same day is practice, not memory.
  expect(review(s, [right], '2026-12-21')).toEqual({ slips: s, mended: 0 });
  const back: string[] = [];
  for (const day of ['2026-12-22', '2026-12-25', '2027-01-01']) {
    expect(dueNow(s, day)).toEqual([wrong.id]);
    const r = review(s, [right], day);
    expect(r.mended).toBe(1);
    s = r.slips;
    back.push(day);
  }
  expect(s).toEqual({});
});

test('missing it again starts over and keeps the reason', () => {
  const s: Slips = { [wrong.id]: { area: 'matematica', due: '2026-12-25', step: 2, why: 1 } };
  expect(review(s, [wrong], '2026-12-25').slips[wrong.id]).toEqual({ area: 'matematica', due: '2026-12-26', step: 0, why: 1 });
});

test('blank answers and questions that cannot be found again stay out', () => {
  expect(review({}, [{ ...wrong, blank: true }, { ...wrong, id: 'otdb-1' }, { ...wrong, id: '__proto__' }], '2026-12-21').slips).toEqual({});
});

test('two notebooks keep the one furthest behind', () => {
  const at = (step: number) => ({ area: 'matematica' as const, due: '2026-12-25', step });
  expect(mergeSlips({ a: at(2), b: at(0) }, { a: at(1), b: at(1), c: at(0) })).toEqual({ a: at(1), b: at(0), c: at(0) });
});

test('the place in the booklet gives the area, whatever the API says', () => {
  expect([areaByPlace(2017, 126), areaByPlace(2010, 95), areaByPlace(2009, 5), areaByPlace(2023, 180)]).toEqual(['ciencias-natureza', 'linguagens', 'ciencias-natureza', 'matematica']);
});

test('topics are unique, and never cross into another area', () => {
  expect(new Set(TOPICS.map(t => t.id)).size).toBe(TOPICS.length);
  for (const q of DUEL_POOL) expect([null, undefined, q.area]).toContain(topicOf(q)?.area);
  const q = { id: 'x', area: 'matematica' as const, context: '', alternatives: [] };
  expect(topicOf({ ...q, prompt: 'Qual é a probabilidade de sair cara?' })?.id).toBe('probabilidade');
  expect(topicOf({ ...q, prompt: 'Quantos dias ele leva?' })).toBeNull();
});
