import { CAST, ROBOTS } from '@/components/cast/data';

export const colourOf = (look: string) => [...CAST, ...ROBOTS].find(c => c.id === look)?.colour ?? '#fff';

/** Ink or paper, whichever reads better printed on that colour. */
export function printOn(colour: string): string {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 120 ? 'var(--page)' : 'var(--ink)';
}
