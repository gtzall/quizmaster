/** The way a paper plane goes: along the runway, up, around once and away. In a box 1080 by 400. */
export const CAIXA = { w: 1080, h: 400 };
/** Where the plane goes around: the names there stay outside the circle. */
export const VOLTA = { x: 664, y: 126, r: 130 };
type Ponto = [number, number];
const CURVAS: [Ponto, Ponto, Ponto, Ponto][] = [
  [[8, 336], [150, 336], [290, 336], [420, 336]],
  [[420, 336], [540, 336], [640, 320], [712, 232]],
  [[712, 232], [780, 148], [748, 34], [664, 36]],
  [[664, 36], [572, 38], [566, 176], [668, 214]],
  [[668, 214], [764, 250], [860, 236], [936, 196]],
];
const em = ([a, b, c, d]: (typeof CURVAS)[number], t: number): Ponto => {
  const u = 1 - t;
  const eixo = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [eixo(0), eixo(1)];
};

/** `n` places along the way, the same distance apart, from the runway to where the plane is. */
export function trilha(n: number): Ponto[] {
  const fino = CURVAS.flatMap(c => Array.from({ length: 80 }, (_, i) => em(c, i / 79)));
  const ate = [0];
  for (let i = 1; i < fino.length; i++) ate.push(ate[i - 1] + Math.hypot(fino[i][0] - fino[i - 1][0], fino[i][1] - fino[i - 1][1]));
  let k = 0;
  return Array.from({ length: n }, (_, i) => {
    const alvo = n < 2 ? 0 : (ate.at(-1)! * i) / (n - 1);
    while (k < ate.length - 1 && ate[k] < alvo) k++;
    return [Math.round(fino[k][0] * 10) / 10, Math.round(fino[k][1] * 10) / 10];
  });
}
