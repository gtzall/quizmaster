const ORDINAL: Record<string, number> = { primeir: 1, segund: 2, terceir: 3 };

/** Lower case, no accents, words only. "2º dia", "dia 2" and "segundo dia" are the same word: dia2. */
const words = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(primeir|segund|terceir)[oa] (?=(dia|serie|ano|fase|exame)\b)/g, (_, o: string) => `${ORDINAL[o]} `)
    .replace(/\b([1-3])[oa]?\s?(dia|serie|ano|fase|exame)\b|\b(dia|serie|fase|exame) ([1-3])\b/g, (_, n1, w1, w2, n2) => `${(w1 ?? w2) === 'ano' ? 'serie' : (w1 ?? w2)}${n1 ?? n2}`)
    .split(' ')
    .filter(Boolean);
/** Say nothing about which one is wanted. */
const EMPTY = new Set(['a', 'as', 'o', 'os', 'e', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'para', 'com', 'prova', 'provas', 'gabarito', 'vestibular']);

/** One letter wrong, missing, extra or swapped with the next one. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

const starts = (h: string, q: string) => h.startsWith(q) || (/^\d\d$/.test(q) && /^\d{4}$/.test(h) && h.endsWith(q));
const typo = (h: string, q: string) => q.length > 3 && !/^\d+$/.test(q) && [-1, 0, 1].some(n => near(h.slice(0, q.length + n), q));

/**
 * Which texts have every word asked for, in any order. A word starts a word of the
 * text. Only one that no text has is taken as a typing slip, so "2024" never brings
 * 2026.
 */
export function search(texts: readonly string[], query: string): boolean[] {
  const have = texts.map(words);
  const asked = words(query).filter(q => !EMPTY.has(q)).map(q => {
    const known = have.some(t => t.some(h => starts(h, q)));
    return (t: string[]) => t.some(h => (known ? starts(h, q) : typo(h, q)));
  });
  return have.map(t => asked.every(ok => ok(t)));
}
