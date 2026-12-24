import { artOf } from './art';
import { badgeById, type BadgeId, type Material, type PatchShape } from './data';

const FORMA: Record<PatchShape, string> = {
  flor: 'M100 8c14 0 18 14 28 17s24-4 33 6 2 24 6 33 19 16 19 36-15 22-19 32 4 24-6 33-24 2-33 6-14 19-28 19-18-15-28-19-24 4-33-6-2-24-6-33-19-12-19-32 15-22 19-36-4-23 6-33 23-3 33-6 14-17 28-17z',
  gota: 'M100 6c26 30 74 62 74 112 0 46-34 74-74 74s-74-28-74-74C26 68 74 36 100 6z',
  escudo: 'M24 28c26 4 52-4 76-20 24 16 50 24 76 20 6 74-12 134-76 164C36 162 18 102 24 28z',
  arco: 'M20 186V96c0-50 34-84 80-84s80 34 80 84v90c0 6-4 10-10 10H30c-6 0-10-4-10-10z',
  pedra: 'M60 14h80c10 0 16 4 20 12l28 62c4 8 4 16 0 24l-28 62c-4 8-10 12-20 12H60c-10 0-16-4-20-12L12 112c-4-8-4-16 0-24l28-62c4-8 10-12 20-12z',
};
const dentro = (e: number) => `transform="translate(100 100) scale(${e}) translate(-100 -100)"`;
/** The same outlines as wax that ran a little before it set. */
const DERRETIDA: Partial<Record<PatchShape, string>> = {
  pedra: 'M47.4 17.4Q58.5 11.2 72.1 10.2Q85.7 9.1 99.7 8.5Q113.7 8 126.7 10.8Q139.6 13.6 149.3 20.9Q159 28.1 165.1 39.5Q171.2 50.9 178.3 62.4Q185.4 74 191.7 86.8Q198 99.6 192.6 112.7Q187.2 125.8 180.1 137.6Q173 149.5 167.6 162.1Q162.3 174.7 151.4 180.8Q140.6 186.8 127.1 186.7Q113.7 186.6 100.3 187.1Q86.9 187.7 73.1 188.2Q59.4 188.6 47.1 184Q34.9 179.3 28.8 166.3Q22.7 153.3 20 139.3Q17.4 125.2 14 112.8Q10.6 100.3 13.8 87.9Q16.9 75.4 21.4 62.6Q25.8 49.7 31 36.6Q36.3 23.5 47.4 17.4z',
  gota: 'M92 16.4Q100 10 108.4 14.6Q116.8 19.1 125.9 26.9Q134.9 34.6 142.3 44.7Q149.8 54.7 157.4 64.3Q165 73.8 168.7 85Q172.5 96.3 172.7 107.7Q173 119 171.6 130.5Q170.3 142 165.9 153.1Q161.5 164.1 154.3 174.5Q147.1 184.9 136 190.9Q124.9 196.8 112.5 195.9Q100 195 88.5 192.1Q77 189.1 66.3 184.6Q55.6 180.1 47.5 171.7Q39.3 163.3 33.9 153Q28.5 142.7 26.3 131.3Q24 119.8 25.4 108.1Q26.8 96.3 29.9 84.6Q33 73 41.5 63.7Q49.9 54.5 58.9 47.2Q68 39.9 76 31.4Q83.9 22.8 92 16.4z',
};

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.length < 7 ? hex[(i + 1) / 2].repeat(2) : hex.slice(i, i + 2), 16));
const hexa = (v: number[]) => `#${v.map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`;
/** Darker or lighter by mixing with black or white. */
const tom = (hex: string, por: number) => hexa(rgb(hex).map(c => c + ((por < 0 ? 18 : 255) - c) * Math.abs(por)));

/** Every colour of a drawing, given how light it is from 0 to 1. */
const pintar = (svg: string, cor: (claro: number) => string) =>
  svg.replace(/#[0-9a-f]{3,8}\b/gi, h => {
    const [r, g, b] = rgb(h);
    return cor((r * 0.3 + g * 0.59 + b * 0.11) / 255);
  });
/** Every gradient of a drawing becomes the colour in its middle. */
const liso = (svg: string) =>
  [...svg.matchAll(/<linearGradient id="([^"]+)".*?stop-color="([^"]+)".*?stop-color="([^"]+)".*?<\/linearGradient>/g)].reduce(
    (s, [tudo, id, a, b]) => s.replace(tudo, '').replaceAll(`url(#${id})`, hexa(rgb(a).map((v, i) => (v + rgb(b)[i]) / 2))),
    svg
  );
/** What is still to be won, in greys that keep the drawing readable. */
const apagada = (svg: string) => pintar(svg, l => hexa([0, 1, 4].map(d => 84 + 162 * l + d)));

/**
 * A drawing raised from the material, without a filter, so it costs nothing to
 * move. It is painted in the tones of the material, and under each shape go its
 * own shade, down and to the right, and its light, up and to the left.
 */
function relevo(svg: string, escuro: string, claro: string, sombra: string, luz: string) {
  const [e, c] = [rgb(escuro), rgb(claro)];
  return pintar(svg, l => hexa(e.map((v, i) => v + (c[i] - v) * l ** 0.62)))
    .split(/(<clipPath.*?<\/clipPath>)/)
    .map((parte, i) =>
      i % 2
        ? parte
        : parte.replace(/<(?:path|circle|ellipse|rect) [^>]*\/>/g, forma => {
            if (/opacity=/.test(forma)) return forma;
            const copia = (cor: string, x: number, y: number, o: number) => `<g transform="translate(${x} ${y})" opacity="${o}">${forma.replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${cor}"`)}</g>`;
            return copia(sombra, 3.2, 4, 0.16) + copia(sombra, 2.1, 2.6, 0.24) + copia(sombra, 1.1, 1.3, 0.34) + copia(luz, -1.3, -1.6, 0.8) + forma;
          })
    )
    .join('');
}

const BRILHO: Record<Material, number> = { feltro: 0, cera: 0.2, esmalte: 0.55, vidro: 0.5, aco: 0.75 };
/** The strip of light over a medal. */
const luzDe = (m: Material, d: string, uid: string) =>
  !BRILHO[m]
    ? ''
    : `<clipPath id="${uid}z"><path d="${d}"/></clipPath><g clip-path="url(#${uid}z)"><g transform="rotate(24 100 100)"><g data-p="luz" fill="#fff" fill-opacity="${(BRILHO[m] / 5).toFixed(3)}">${[23, 18, 13, 9, 5].map(w => `<path d="M${21 - w}-60h${w * 2}v320h${-w * 2}z"/>`).join('')}</g></g></g>`;
/** The light alone, to move over a medal without drawing the medal again. */
export const luzSvg = (id: BadgeId, uid: string) => luzDe(badgeById(id)!.material, FORMA[badgeById(id)!.shape], uid);

/**
 * One medal as SVG text, also used to save it as a picture. Every material is
 * lit from the top left. The parts that move while it is being made carry
 * data-p, and `viva` leaves the light out, because it moves in a drawing of its own.
 *
 * No filter, radial gradient, gradient line or gradient of more than four stops:
 * the browser stops for a quarter of a second the first time it meets one. What
 * is animated has plain colours.
 */
export function medalhaSvg(id: BadgeId, uid: string, locked = false, viva = false): string {
  const svg = desenho(id, uid, locked, viva);
  return locked ? apagada(svg) : svg;
}

function desenho(id: BadgeId, uid: string, locked: boolean, viva: boolean): string {
  const b = badgeById(id)!;
  const d = FORMA[b.shape];
  const c = b.colour;
  const u = (n: string) => `url(#${uid}${n})`;
  const cara = `<g transform="translate(20 30) scale(.67)">${artOf(b.who, uid + 'A', locked ? 'asleep' : 'rest')}</g>`;

  const corte = (e: number, n: string) => `<clipPath id="${uid}${n}"><path ${dentro(e)} d="${d}"/></clipPath>`;
  const reto = (n: string, paradas: [number, string][], v = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${uid}${n}" ${v}>${paradas.map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  /** Soft edges are lines one over the other, each wider and as faint as the last. */
  const camadas = (larguras: number[], linha: (w: number) => string) => larguras.map(linha).join('');
  const contorno = b.material === 'cera' ? DERRETIDA[b.shape]! : d;
  const sombra = `<g data-p="sombra" transform="translate(3 9) translate(100 100) scale(.97) translate(-100 -100)" fill="#1b1430" stroke="#1b1430" stroke-linejoin="round" opacity=".3">${camadas([1, 4, 7, 10, 13], w => `<path d="${contorno}" stroke-width="${w}" opacity=".2"/>`)}</g>`;
  /** A rounded body: the outline moved away from the lamp leaves light on one side, and moved towards it leaves shade on the other. */
  const borda = (forma: string, larguras: number[], luzes: number, sombras: number) =>
    `<clipPath id="${uid}j"><path d="${forma}"/></clipPath><g clip-path="${u('j')}" fill="none">${camadas(larguras, w => `<path d="${forma}" transform="translate(${w * 0.34} ${w * 0.42})" stroke="#fff" stroke-opacity="${luzes}" stroke-width="${w}"/><path d="${forma}" transform="translate(${w * -0.34} ${w * -0.42})" stroke="#17131c" stroke-opacity="${sombras}" stroke-width="${w}"/>`)}</g>`;
  /** A glow, from the widest and faintest to the middle. */
  const brilho = (x: number, y: number, forca: number) => camadas([84, 76, 68, 60, 52, 44, 36, 28, 20], r => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity="${forca}"/>`);
  const luz = viva ? '' : luzDe(b.material, d, uid);
  /** Still hot from the fire. Only seen while it is being made. */
  const quente = `<path data-p="quente" d="${d}" fill="#ff5b2e" opacity="0"/>`;
  const aco = reto('m', [[0, '#f4f6fa'], [0.34, '#9fa8b8'], [0.62, '#eceff5'], [1, '#828a9a']]);

  switch (b.material) {
    case 'feltro':
      return (
        sombra +
        // Loose fibres of the cloth, a small piece repeated.
        `<pattern id="${uid}n" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(18)" fill="none" stroke-width="1" stroke-linecap="round"><path stroke="#17131c" stroke-opacity=".2" d="M3 4l4 2M14 2l-2 4M25 6l5-1M8 13l3 3M20 12l4 3M31 14l-3 4M2 22l5-1M15 21l1 5M25 23l4 2M9 30l4-2M21 31l-3-3M32 29l-2 3"/><path stroke="#fff" stroke-opacity=".3" d="M9 5l3-2M19 6l3 3M3 12l1 4M14 11l4-2M27 11l3-1M9 20l3 3M20 18l3-3M31 22l-2 3M4 29l3 2M15 31l3 1M27 29l1-4"/></pattern>` +
        `<g data-p="base"><path d="${d}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="${d}" fill="${c}"/><path d="${d}" fill="${u('n')}"/>${borda(d, [3, 7, 11], 0.16, 0.12)}` +
        `<path d="${d}" transform="translate(100 102) scale(.88) translate(-100 -100)" fill="none" stroke="#17131c" stroke-opacity=".28" stroke-width="4.500" stroke-dasharray="13 9" stroke-linecap="round"/><path d="${d}" ${dentro(0.88)} fill="none" stroke="#fff" stroke-width="4.500" stroke-dasharray="13 9" stroke-linecap="round"/><g ${dentro(0.88)}><path data-p="linha" pathLength="1000" d="${d}" fill="none" stroke="${c}" stroke-width="11" opacity="0"/></g></g>` +
        `${corte(0.84, 'k')}<g clip-path="${u('k')}"><g data-p="cara">${cara}</g></g>`
      );
    case 'cera':
      return (
        sombra +
        reto('v', [[0, tom(c, 0.16)], [1, tom(c, -0.2)]]) +
        reto('w', [[0, tom(c, -0.38)], [1, tom(c, -0.14)]]) +
        `<g data-p="base"><path d="${contorno}" fill="${u('v')}"/>${borda(contorno, [4, 9, 15, 22], 0.17, 0.07)}<path d="${contorno}" ${dentro(0.93)} fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="${b.shape === 'gota' ? '0 76 13 3 2 6' : '0 1 9 3 2 85'}"/></g>` +
        // The seal leaves a floor with its own wall: dark where the lamp does not reach, lit across from it.
        `<g data-p="marca"><path d="${d}" ${dentro(0.85)} fill="${tom(c, 0.34)}"/><path d="${d}" transform="translate(99 98.500) scale(.835) translate(-100 -100)" fill="${tom(c, -0.5)}"/><path d="${d}" ${dentro(0.815)} fill="${u('w')}"/>` +
        `${corte(0.815, 'k')}<g clip-path="${u('k')}">${relevo(cara, tom(c, -0.42), tom(c, 0.42), tom(c, -0.66), tom(c, 0.62))}</g></g>` +
        luz
      );
    case 'esmalte':
      return (
        sombra +
        aco +
        `<g data-p="base"><path d="${d}" fill="${u('m')}"/>${borda(d, [3, 6, 10], 0.4, 0.14)}<path d="${d}" ${dentro(0.885)} fill="#5d6574"/><path d="${d}" ${dentro(0.865)} fill="#c9cedb"/></g>${corte(0.865, 'k')}` +
        `<g clip-path="${u('k')}"><g data-p="cor"><path d="M0 0h200v260H0z" fill="${c}"/><path d="M0 0h200v34Q90 40 0 116z" fill="${tom(c, 0.3)}" fill-opacity=".4"/><path d="M200 60v200H0v-74q130-10 200-126z" fill="${tom(c, -0.3)}" fill-opacity=".22"/><path d="M-60 2q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0v12H-60z" fill="${tom(c, 0.22)}"/></g><g data-p="cara">${cara}</g>` +
        `<path data-p="verniz" d="M-10-10h220v64C150 30 70 40-10 92z" fill="#fff" fill-opacity=".2"/></g>` +
        `<path d="${d}" ${dentro(0.865)} fill="none" stroke="#17131c" stroke-opacity=".3" stroke-width="2.500"/>` +
        luz
      );
    case 'vidro':
      return (
        sombra +
        `<g data-p="base"><path d="${d}" fill="${tom(c, -0.04)}"/>${corte(0.93, 'k')}<g clip-path="${u('k')}">${brilho(70, 58, 0.075)}<g data-p="cara">${liso(cara)}</g><path d="${d}" fill="${c}" fill-opacity=".16"/>${brilho(124, 188, 0.085)}</g>${borda(d, [4, 9, 15, 21], 0.2, 0.05)}<path d="${d}" ${dentro(0.93)} fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500"/></g>` +
        `<path data-p="verniz" d="M46 62c12-22 28-33 50-36-20 12-32 26-40 46-3 7-14 0-10-10z" fill="#fff" fill-opacity=".88"/><circle data-p="verniz" cx="45" cy="92" r="4.500" fill="#fff" fill-opacity=".88"/>` +
        quente +
        luz
      );
    case 'aco':
      return (
        sombra +
        aco +
        reto('v', [[0, tom(c, 0.2)], [0.5, c], [1, tom(c, -0.3)]]) +
        `<g data-p="base"><path d="${d}" fill="${u('m')}"/>${borda(d, [3, 6, 10], 0.45, 0.16)}<path d="${d}" ${dentro(0.9)} fill="none" stroke="#17131c" stroke-opacity=".4" stroke-width="3" stroke-dasharray=".1 6.500" stroke-linecap="round"/></g>` +
        `<g data-p="marca"><path d="${d}" ${dentro(0.84)} fill="${tom(c, -0.45)}"/><path d="${d}" transform="translate(101 102) scale(.825) translate(-100 -100)" fill="${u('v')}"/>` +
        `${corte(0.82, 'k')}<g clip-path="${u('k')}">${relevo(cara, '#515a6c', '#f6f8fb', '#3f4657', '#ffffff')}</g></g>` +
        quente +
        luz
      );
  }
}
