/** Pen strokes of our own, drawn around words that are already on the page. In pixels of the sheet. */
export interface Caixa {
  x: number;
  y: number;
  l: number;
  a: number;
}
/** How a hand marks each thing: a word gets a circle, a sentence a line under it, a paragraph a bracket beside it. */
export type Jeito = 'circulo' | 'linha' | 'onda' | 'chave';

/** Between -0.5 and 0.5. The same mark is always drawn the same way, so it does not shake when the page is measured again. */
const acaso = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};
const f = (n: number) => n.toFixed(1);

export function traco(jeito: Jeito, { x, y, l, a }: Caixa, n: number): string {
  if (jeito === 'circulo') {
    // A little more than one turn, each point farther out, so the end passes outside the start.
    const pontos = Array.from({ length: 17 }, (_, i) => {
      const t = -2.3 + acaso(n) * 0.5 + (i / 16) * 6.75;
      const canto = (v: number) => Math.sign(v) * Math.abs(v) ** 0.6;
      // Two pixels off the word: the space between words has no more than five.
      return [x + l / 2 + canto(Math.cos(t)) * (l / 2 + 2 + i * 0.1), y + a / 2 + canto(Math.sin(t)) * (a / 2 + i * 0.12) + acaso(n * 31 + i)];
    });
    return pontos.reduce((d, [px, py], i) => {
      if (!i) return `M${f(px)} ${f(py)}`;
      const [qx, qy] = pontos[i + 1] ?? [px, py];
      return `${d}Q${f(px)} ${f(py)} ${f((px + qx) / 2)} ${f((py + qy) / 2)}`;
    }, '');
  }
  // In the margin of the sheet, off the letters.
  if (jeito === 'chave') return `M${f(x - 4)} ${f(y + 2)}q-6 0 -5.500 7L${f(x - 10 + acaso(n))} ${f(y + a / 2)}L${f(x - 9.5)} ${f(y + a - 9)}q-.5 7 5.500 7`;
  const base = y + a - 0.5;
  if (jeito === 'onda') return `M${f(x)} ${f(base)}${'q2.500 -3.500 5 0t5 0'.repeat(Math.max(1, Math.round(l / 10)))}`;
  return `M${f(x)} ${f(base + acaso(n) * 1.5)}Q${f(x + l * 0.4)} ${f(base + 1.5 + acaso(n + 7))} ${f(x + l)} ${f(base + acaso(n + 3) * 1.5)}`;
}
