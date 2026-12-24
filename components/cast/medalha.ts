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
const sRGB = 'color-interpolation-filters="sRGB"';

/** Darker or lighter by mixing with black or white. */
function tom(hex: string, por: number) {
  const alvo = por < 0 ? 18 : 255;
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).map(c => Math.round(c + (alvo - c) * Math.abs(por)));
  return `#${v.map(c => c.toString(16).padStart(2, '0')).join('')}`;
}

const BRILHO: Record<Material, number> = { feltro: 0, cera: 0.2, esmalte: 0.55, vidro: 0.5, aco: 0.75 };
/** The strip of light over a medal. */
const luzDe = (m: Material, d: string, uid: string) =>
  !BRILHO[m]
    ? ''
    : `<clipPath id="${uid}z"><path d="${d}"/></clipPath><linearGradient id="${uid}y"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${BRILHO[m]}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><g clip-path="url(#${uid}z)"><g transform="rotate(24 100 100)"><rect data-p="luz" x="-4" y="-60" width="50" height="320" fill="url(#${uid}y)"/></g></g>`;
/** The light alone, to move over a medal without drawing the medal again. */
export const luzSvg = (id: BadgeId, uid: string) => luzDe(badgeById(id)!.material, FORMA[badgeById(id)!.shape], uid);

/**
 * One medal as SVG text, also used to save it as a picture. Every material is
 * lit from the top left. The parts that move while it is being made carry
 * data-p. `viva`: the light is left out, because it moves in a drawing of its own.
 */
export function medalhaSvg(id: BadgeId, uid: string, locked = false, viva = false): string {
  const b = badgeById(id)!;
  const d = FORMA[b.shape];
  const c = b.colour;
  const u = (n: string) => `url(#${uid}${n})`;
  /** Each copy of the drawing has its own ids. */
  const cara = (copia = 'A') => `<g transform="translate(20 30) scale(.67)">${artOf(b.who, uid + copia, locked ? 'asleep' : 'rest')}</g>`;

  const corte = (e: number, n: string) => `<clipPath id="${uid}${n}"><path ${dentro(e)} d="${d}"/></clipPath>`;
  const reto = (n: string, paradas: [number, string][], v = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${uid}${n}" ${v}>${paradas.map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  const sombra = `<filter id="${uid}s" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="5"/></filter><path data-p="sombra" d="${d}" transform="translate(0 7)" fill="#1b1430" fill-opacity=".3" filter="${u('s')}"/>`;
  /** The drawing pressed into the material: only its lights and its shadows. */
  const relevo =
    `<filter id="${uid}r" x="0" y="0" width="100%" height="100%" ${sRGB}><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .32 .5 .2 0 .06"/><feGaussianBlur stdDeviation="1.100"/>` +
    `<feDiffuseLighting surfaceScale="9" lighting-color="#fff"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting><feGaussianBlur stdDeviation=".35" result="l"/>` +
    `<feColorMatrix in="l" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 4.200 0 0 0 -3.300" result="h"/><feColorMatrix in="l" values="0 0 0 0 .08 0 0 0 0 .06 0 0 0 0 .12 -1.700 0 0 0 1.260" result="e"/><feMerge><feMergeNode in="e"/><feMergeNode in="h"/></feMerge></filter>` +
    `<filter id="${uid}g" ${sRGB}><feColorMatrix type="saturate" values="0"/></filter>`;
  /** A rounded body: the light runs along its edge. */
  const corpo = (fundo: number, brilho: number, foco: number) =>
    `<filter id="${uid}b" x="-8%" y="-8%" width="116%" height="116%" ${sRGB}><feGaussianBlur in="SourceAlpha" stdDeviation="${fundo}" result="a"/><feSpecularLighting in="a" surfaceScale="${fundo * 1.3}" specularConstant="${brilho}" specularExponent="${foco}" lighting-color="#fff"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in2="SourceAlpha" operator="in" result="l"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="l"/></feMerge></filter>`;
  const luz = viva ? '' : luzDe(b.material, d, uid);
  /** Still hot from the fire. Only seen while it is being made. */
  const quente = `<path data-p="quente" d="${d}" fill="#ff5b2e" opacity="0"/>`;
  const aco = reto('m', [[0, '#fbfcfe'], [0.24, '#a4acba'], [0.42, '#eceff5'], [0.66, '#7a8292'], [0.86, '#d3d8e2'], [1, '#8d95a4']]);

  switch (b.material) {
    case 'feltro':
      return (
        sombra +
        `<filter id="${uid}w" x="-20%" y="-20%" width="140%" height="140%" ${sRGB}><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feComponentTransfer result="a"><feFuncA type="linear" slope="14" intercept="-.6"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="a" operator="in"/></filter>` +
        `<filter id="${uid}n" x="0" y="0" width="100%" height="100%" ${sRGB}><feTurbulence type="fractalNoise" baseFrequency=".55 .8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .06 0 0 0 0 .2 0 0 0 1.500 -.66"/><feComposite in2="SourceAlpha" operator="in"/></filter>` +
        `<g data-p="base"><path d="${d}" filter="${u('w')}"/><path d="${d}" fill="${c}"/><path d="${d}" filter="${u('n')}" opacity=".5"/>` +
        `<path d="${d}" transform="translate(100 102) scale(.88) translate(-100 -100)" fill="none" stroke="#17131c" stroke-opacity=".28" stroke-width="4.500" stroke-dasharray="13 9" stroke-linecap="round"/><path d="${d}" ${dentro(0.88)} fill="none" stroke="#fff" stroke-width="4.500" stroke-dasharray="13 9" stroke-linecap="round"/><g ${dentro(0.88)}><path data-p="linha" pathLength="1000" d="${d}" fill="none" stroke="${c}" stroke-width="11" opacity="0"/></g></g>` +
        `${corte(0.84, 'k')}<g clip-path="${u('k')}"><g data-p="cara">${cara()}</g></g>`
      );
    case 'cera':
      return (
        sombra +
        relevo +
        corpo(6, 0.95, 22) +
        `<filter id="${uid}t" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".019" numOctaves="1" seed="${b.name.length}"/><feDisplacementMap in="SourceGraphic" scale="30" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.800"/><feComponentTransfer><feFuncA type="linear" slope="5" intercept="-2"/></feComponentTransfer></filter>` +
        reto('v', [[0, tom(c, 0.12)], [1, tom(c, -0.3)]]) +
        `<g data-p="base" filter="${u('b')}"><path d="${d}" ${dentro(1.03)} fill="${u('v')}" filter="${u('t')}"/></g>` +
        `<g data-p="marca"><path d="${d}" ${dentro(0.84)} fill="${tom(c, -0.36)}"/><path d="${d}" transform="translate(101.500 102.500) scale(.825) translate(-100 -100)" fill="${tom(c, -0.06)}"/>` +
        `${corte(0.82, 'k')}<g clip-path="${u('k')}"><g filter="${u('g')}" opacity=".26">${cara('B')}</g><g filter="${u('r')}"><rect x="0" y="0" width="200" height="200" fill="none"/>${cara()}</g></g></g>` +
        luz
      );
    case 'esmalte':
      return (
        sombra +
        aco +
        corpo(2.5, 0.7, 16) +
        reto('v', [[0, tom(c, 0.22)], [0.55, c], [1, tom(c, -0.2)]]) +
        `<g data-p="base"><path d="${d}" fill="${u('m')}" filter="${u('b')}"/><path d="${d}" ${dentro(0.885)} fill="#5d6574"/><path d="${d}" ${dentro(0.865)} fill="#c9cedb"/></g>${corte(0.865, 'k')}` +
        `<g clip-path="${u('k')}"><g data-p="cor"><rect width="200" height="260" fill="${u('v')}"/><path d="M-60 2q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0v12H-60z" fill="${tom(c, 0.22)}"/></g><g data-p="cara">${cara()}</g>` +
        `<path data-p="verniz" d="M-10-10h220v64C150 30 70 40-10 92z" fill="#fff" fill-opacity=".2"/></g>` +
        `<path d="${d}" ${dentro(0.865)} fill="none" stroke="#17131c" stroke-opacity=".3" stroke-width="2.500"/>` +
        luz
      );
    case 'vidro':
      return (
        sombra +
        corpo(9, 1.25, 30) +
        `<radialGradient id="${uid}v" cx=".42" cy=".34" r=".78"><stop offset="0" stop-color="${tom(c, 0.62)}"/><stop offset=".6" stop-color="${tom(c, 0.12)}"/><stop offset="1" stop-color="${tom(c, -0.34)}"/></radialGradient>` +
        `<radialGradient id="${uid}x" cx=".64" cy=".9" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
        `<g data-p="base" filter="${u('b')}"><path d="${d}" fill="${u('v')}"/>${corte(0.93, 'k')}<g clip-path="${u('k')}"><g data-p="cara" opacity=".94">${cara()}</g><path d="${d}" fill="${c}" fill-opacity=".12"/></g><path d="${d}" fill="${u('x')}"/><path d="${d}" ${dentro(0.93)} fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500"/></g>` +
        `<path data-p="verniz" d="M46 62c12-22 28-33 50-36-20 12-32 26-40 46-3 7-14 0-10-10z" fill="#fff" fill-opacity=".88"/><circle data-p="verniz" cx="45" cy="92" r="4.500" fill="#fff" fill-opacity=".88"/>` +
        quente +
        luz
      );
    case 'aco':
      return (
        sombra +
        relevo +
        aco +
        corpo(3, 0.8, 18) +
        reto('v', [[0, tom(c, 0.2)], [0.5, c], [1, tom(c, -0.3)]]) +
        `<filter id="${uid}h" ${sRGB}><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".5" intercept=".4"/><feFuncG type="linear" slope=".5" intercept=".42"/><feFuncB type="linear" slope=".5" intercept=".47"/></feComponentTransfer></filter>` +
        `<g data-p="base"><path d="${d}" fill="${u('m')}" filter="${u('b')}"/><path d="${d}" ${dentro(0.9)} fill="none" stroke="#17131c" stroke-opacity=".4" stroke-width="3" stroke-dasharray=".1 6.500" stroke-linecap="round"/></g>` +
        `<g data-p="marca"><path d="${d}" ${dentro(0.84)} fill="${tom(c, -0.45)}"/><path d="${d}" transform="translate(101 102) scale(.825) translate(-100 -100)" fill="${u('v')}"/>` +
        `${corte(0.82, 'k')}<g clip-path="${u('k')}"><g filter="${u('h')}">${cara('B')}</g><g filter="${u('r')}"><rect width="200" height="200" fill="none"/>${cara()}</g></g></g>` +
        quente +
        luz
      );
  }
}
