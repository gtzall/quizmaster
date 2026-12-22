const DEG = 180 / Math.PI;

/**
 * Two-bone reach. Bones hang along +y from the joint; the answer is the turn of
 * each bone in degrees. `bend` 1 folds clockwise first, -1 the other way.
 */
export function reach(tx: number, ty: number, a: number, b: number, bend: 1 | -1): [number, number] {
  const d = Math.min(Math.max(Math.hypot(tx, ty), Math.abs(a - b) + 0.5), a + b - 0.01);
  const toward = Math.atan2(-tx, ty) * DEG;
  const first = Math.acos((a * a + d * d - b * b) / (2 * a * d)) * DEG;
  const fold = 180 - Math.acos((a * a + b * b - d * d) / (2 * a * b)) * DEG;
  return [toward + bend * first, -bend * fold];
}

/** Keeps an arm's angle in one continuous range, so blends never swing the long way round. */
export function unwrap(angle: number, side: 1 | -1): number {
  const v = angle * side;
  const wrapped = v < -120 ? v + 360 : v > 240 ? v - 360 : v;
  return wrapped * side;
}

export const round = (n: number) => Math.round(n * 100) / 100;

/** The same direction written between -180 and 180. */
export const near = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;
