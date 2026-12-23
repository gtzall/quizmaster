/** Lower case, no accents, words only. */
const words = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** One letter wrong, missing, extra or swapped with the next one. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** Every word asked for starts a word of the text, give or take one letter in the longer ones. */
export function matches(text: string, query: string): boolean {
  const have = words(text);
  return words(query).every(q => have.some(h => h.startsWith(q) || (q.length > 3 && [-1, 0, 1].some(n => near(h.slice(0, q.length + n), q)))));
}
