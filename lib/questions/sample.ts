export type Rng = () => number;

/** Small seeded PRNG (mulberry32) so tests and bot rounds are reproducible. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sample<T>(
  items: readonly T[],
  count: number,
  rng: Rng = Math.random
): T[] {
  return shuffle(items, rng).slice(0, Math.max(0, count));
}

/** Picks `count` items spread as evenly as possible across groups. */
export function sampleEvenly<T, K extends string>(
  items: readonly T[],
  key: (item: T) => K,
  count: number,
  rng: Rng = Math.random
): T[] {
  const groups = new Map<K, T[]>();
  for (const item of shuffle(items, rng)) {
    const k = key(item);
    groups.set(k, [...(groups.get(k) ?? []), item]);
  }
  const out: T[] = [];
  const lists = [...groups.values()];
  for (
    let round = 0;
    out.length < count && lists.some(l => l.length > round);
    round++
  ) {
    for (const list of lists) {
      if (out.length < count && list[round]) out.push(list[round]);
    }
  }
  return out;
}
