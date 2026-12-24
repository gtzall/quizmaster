/**
 * When each bubble of a sheet is corrected, in ms. It starts slowly, gathers
 * speed, and waits a moment before the last one.
 */
export function ritmo(n: number, comeco = 0): number[] {
  const dura = Math.min(2100, 700 + n * 30);
  return Array.from({ length: n }, (_, i) => Math.round(comeco + (n > 1 ? dura * (1 - (1 - i / (n - 1)) ** 1.7) : 0) + (i === n - 1 && n > 1 ? 340 : 0)));
}
