import type { Seat } from '@/components/ranking/Columns';
import { mixed } from '@/components/ranking/seats';

const seat = (key: string, look: string, hits: number) => ({ key, look, hits, position: 9 - hits }) as Seat;

test('tied neighbours with the same character are kept apart, and nobody passes a different score', () => {
  const out = mixed([seat('a', 'bruxa', 1), seat('b', 'bruxa', 1), seat('c', 'nerd', 1), seat('d', 'bruxa', 2), seat('e', 'bruxa', 3)]);
  expect(out.map(p => p.key)).toEqual(['a', 'c', 'b', 'd', 'e']);
  expect(out.map(p => p.hits)).toEqual([1, 1, 1, 2, 3]);
});
