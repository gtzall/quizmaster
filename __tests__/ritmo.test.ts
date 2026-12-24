import { ritmo } from '@/lib/game/ritmo';

it('corrects in order, faster and faster, and waits before the last one', () => {
  for (const n of [1, 2, 10, 45, 90, 100]) {
    const t = ritmo(n, 200);
    expect(t).toHaveLength(n);
    expect(t[0]).toBeGreaterThanOrEqual(200);
    expect(t.every((x, i) => !i || x >= t[i - 1])).toBe(true);
    expect(t.at(-1)! - 200).toBeLessThan(2500);
  }
  const t = ritmo(45);
  expect(t[1] - t[0]).toBeGreaterThan(t[41] - t[40]);
  expect(t[44] - t[43]).toBeGreaterThanOrEqual(340);
  expect(ritmo(0)).toEqual([]);
});
