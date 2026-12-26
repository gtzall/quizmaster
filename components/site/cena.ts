import { artOf } from '@/components/cast/art';
import type { CharacterId } from '@/components/cast/types';

/**
 * The last scene of every page: the class goes home by bus. Two inks, blue at three strengths and coral.
 * The street and the bus are two files, so the bus can arrive while the street stands still. Both are written
 * from here at build time and served as images, so no page carries the drawing in its own code.
 */
const TINTA = '#1d2a57';
const MEIO = '#7f9be8';
const CLARO = '#dce5fb';
const CORAL = '#ff6a4d';

const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const l = (d: string, w = 4, cor = TINTA) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${rx ? ` rx="${rx}"` : ''}/>`;
const o = (x: number, y: number, raio: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${raio}" fill="${fill}"/>`;
const svg = (w: number, h: number, dentro: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${dentro}</svg>`;

const canais = (hex: string) => {
  const c = hex.length < 7 ? [...hex.slice(1, 4)].map(x => x + x) : [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)];
  return c.map(x => parseInt(x, 16));
};
/** Any colour, by how light it is, in the blue of the street. */
export function tingir(hex: string) {
  const [vr, vg, vb] = canais(hex);
  const luz = (0.3 * vr + 0.59 * vg + 0.11 * vb) / 255;
  const [de, ate, t] = luz < 0.5 ? [TINTA, MEIO, luz * 2] : [MEIO, '#ffffff', luz * 2 - 1];
  const [a, b] = [canais(de), canais(ate)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}${hex.length === 5 ? hex[4] + hex[4] : hex.slice(7)}`;
}
const pessoa = (id: CharacterId, uid: string) => artOf(id, uid).replace(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?=")/gi, tingir);

export const RUA = { w: 1920, h: 460 };
const CHAO = 372;

/** A house of the street: the walls, the roof or the slab, and what people put on top of it. */
function casa(x: number, w: number, h: number, topo: 'telha' | 'laje' | 'caixa', janelas: number, porta = true) {
  const y = CHAO - h;
  const passo = w / janelas;
  const fila = (yy: number, pula = -1) => Array.from({ length: janelas }, (_, i) => (i === pula ? '' : r(Math.round(x + passo * i + passo / 2 - 13), yy, 26, 34, CLARO, 3))).join('');
  const alto = h > 130;
  return (
    r(x, y, w, h, MEIO) +
    (topo === 'telha' ? p(`M${x - 12} ${y + 2}L${x + 14} ${y - 34}H${x + w - 14}L${x + w + 12} ${y + 2}z`, TINTA) : r(x - 6, y - 8, w + 12, 12, TINTA)) +
    (topo === 'caixa' ? p(`M${x + w - 74} ${y - 8}l5-36h44l5 36z`, MEIO) + r(x + w - 73, y - 50, 52, 9, TINTA, 4) + l(`M${x + 24} ${y - 8}v-52M${x + 8} ${y - 50}h32M${x + 13} ${y - 40}h22`, 3.5) : '') +
    fila(y + 26) +
    (alto ? fila(CHAO - 78, porta ? janelas - 1 : -1) : '') +
    (porta ? r(Math.round(x + w - passo / 2 - 17), CHAO - 66, 34, 66, TINTA, 3) : '')
  );
}
/** Bricks left bare, as on any wall that is still being finished. */
const tijolos = (x: number, y: number) => l([[0, 0], [30, 0], [15, 12], [45, 12], [0, 24], [30, 24]].map(([a, b]) => `M${x + a} ${y + b}h18`).join(''), 4);
const varal = (x: number, y: number, w: number) => l(`M${x} ${y}v-46M${x + w} ${y}v-46M${x} ${y - 42}q${w / 2} 12 ${w} 0`, 3) + p(`M${x + 14} ${y - 39}l12-2 8 4 8-3 12 3-3 10h-6v18h-24v-18h-6z`, '#fff') + p(`M${x + 66} ${y - 35}h28v30h-28z`, CORAL);
const arvore = (x: number, s: number) => r(x - 5, CHAO - 74 * s, 10, 74 * s, TINTA) + o(x, CHAO - 104 * s, 46 * s, TINTA) + o(x - 34 * s, CHAO - 82 * s, 32 * s, TINTA) + o(x + 34 * s, CHAO - 80 * s, 34 * s, TINTA);
const poste = (x: number) => r(x - 5, 118, 10, CHAO - 118, TINTA) + r(x - 44, 132, 88, 8, TINTA) + r(x + 8, 156, 20, 32, TINTA, 4) + [-38, -14, 14, 38].map(d => r(x + d - 3, 122, 6, 12, TINTA)).join('');
const ave = (x: number, y: number) => p(`M${x - 13} ${y - 10}c5-9 13-10 18-5 1-7 11-9 13-1l6 3-7 2c-1 9-9 13-17 11l-15 3z`, TINTA);
/** Small houses stacked on the hill, further away. */
const morro = (casas: [number, number, number][]) => casas.map(([x, y, w]) => r(x, y, w, w * 0.8, '#fff') + p(`M${x - 4} ${y + 1}l${w / 2 + 4}-${w * 0.42} ${w / 2 + 4} ${w * 0.42}z`, MEIO) + r(x + w * 0.36, y + w * 0.3, w * 0.28, w * 0.5, MEIO)).join('');

export function rua() {
  // Every span hangs from one pole to the next.
  const fios = [0, 14].map(d => l([-350, 210, 770, 1330, 1890].map(x => `M${x} ${134 + d}q280 ${74 + d / 2} 560 0`).join(''), 2.5)).join('');
  return svg(
    RUA.w,
    RUA.h,
    o(1180, 236, 150, CORAL) +
      p('M0 292C150 210 260 176 420 214C560 246 640 268 760 236C900 196 1010 210 1120 256C1280 316 1400 268 1520 208C1660 140 1790 158 1920 226V380H0z', CLARO) +
      morro([[330, 232, 34], [384, 218, 30], [430, 240, 38], [288, 254, 30], [1530, 226, 36], [1588, 196, 32], [1640, 218, 38], [1700, 190, 30], [1744, 220, 36], [1484, 250, 30], [860, 242, 34], [912, 232, 30]]) +
      // The school they are leaving: the clock, the flag and the lights off.
      r(18, CHAO - 164, 300, 164, MEIO) +
      p(`M118 ${CHAO - 164}V${CHAO - 206}l50-28 50 28v42z`, MEIO) +
      p(`M106 ${CHAO - 200}l62-40 62 40z`, TINTA) +
      o(168, CHAO - 178, 19, '#fff') +
      l(`M168 ${CHAO - 189}v11l8 5`, 4) +
      r(8, CHAO - 170, 102, 12, TINTA) +
      r(226, CHAO - 170, 102, 12, TINTA) +
      [40, 84, 226, 270].map(x => r(x, CHAO - 138, 28, 38, TINTA, 3) + r(x, CHAO - 76, 28, 38, TINTA, 3)).join('') +
      p(`M136 ${CHAO}v-66a32 32 0 0 1 64 0v66z`, TINTA) +
      casa(400, 176, 120, 'telha', 3) +
      casa(604, 150, 172, 'caixa', 3) +
      casa(1160, 170, 126, 'laje', 3) +
      varal(1590, CHAO - 124, 122) +
      casa(1356, 150, 176, 'telha', 3) +
      casa(1534, 210, 116, 'laje', 4) +
      casa(1790, 160, 158, 'telha', 3, false) +
      tijolos(414, CHAO - 44) +
      tijolos(1548, CHAO - 42) +
      tijolos(618, CHAO - 104) +
      // The bakery, with its awning.
      r(792, CHAO - 116, 330, 116, MEIO) +
      r(786, CHAO - 126, 342, 14, TINTA) +
      r(816, CHAO - 66, 190, 66, CLARO) +
      r(1036, CHAO - 74, 54, 74, TINTA, 3) +
      Array.from({ length: 11 }, (_, i) => p(`M${804 + i * 20} ${CHAO - 98}h20v30a10 10 0 0 1-20 0z`, i % 2 ? '#fff' : CORAL)).join('') +
      arvore(362, 0.82) +
      arvore(1144, 0.72) +
      arvore(1764, 0.95) +
      [210, 770, 1330, 1890].map(poste).join('') +
      fios +
      ave(470, 170) +
      ave(500, 170) +
      ave(1500, 162) +
      r(0, CHAO, RUA.w, RUA.h - CHAO, TINTA) +
      r(0, CHAO, RUA.w, 9, MEIO) +
      Array.from({ length: 16 }, (_, i) => r(20 + i * 124, 436, 62, 7, MEIO, 3)).join('')
  );
}

export const ONIBUS = { w: 860, h: 300 };
/** From the back seat to the front. The robot drives. */
const BANCOS: CharacterId[] = ['skatista', 'gotica', 'nerd', 'estilosa', 'bruxa', 'descolado'];

export function onibus() {
  const y = 62;
  const janela = (x: number, w: number) => r(x, y + 22, w, 104, CLARO, 12);
  const sentado = (id: CharacterId, uid: string, x: number, w: number, lado = 126, dy = 0) =>
    `<clipPath id="j${uid}"><rect x="${x}" y="${y + 22}" width="${w}" height="104" rx="12"/></clipPath><g clip-path="url(#j${uid})"><svg x="${x + w / 2 - lado / 2}" y="${y + 24 + dy}" width="${lado}" height="${lado * 1.0833}" viewBox="0 0 240 260">${pessoa(id, uid)}</svg></g>`;
  const bancos = BANCOS.map((id, i) => janela(34 + i * 88, 80) + sentado(id, `o${i}`, 34 + i * 88, 80)).join('');
  const roda = (x: number) => p(`M${x - 50} 250a50 50 0 0 1 100 0z`, TINTA) + o(x, 254, 38, TINTA) + o(x, 254, 21, CLARO) + o(x, 254, 8, TINTA);
  return svg(
    ONIBUS.w,
    ONIBUS.h,
    // On the roof, because he does not pay the fare.
    `<svg x="150" y="-12" width="74" height="80" viewBox="0 0 240 260">${pessoa('pombo', 'op')}</svg>` +
      p(`M12 ${y + 24}Q12 ${y} 36 ${y}H806Q836 ${y} 841 ${y + 30}L852 ${y + 122}V238Q852 252 838 252H26Q12 252 12 238z`, CORAL) +
      r(330, y - 12, 150, 14, TINTA, 6) +
      bancos +
      // The dog has the front window, open, and his head out of it.
      janela(562, 80) +
      `<svg x="536" y="${y - 14}" width="134" height="140" viewBox="0 0 240 251">${pessoa('caramelo', 'oc')}</svg>` +
      r(20, y + 126, 640, 10, TINTA) +
      r(666, y + 22, 74, 168, TINTA, 10) +
      r(672, y + 28, 28, 154, CLARO, 6) +
      r(706, y + 28, 28, 154, CLARO, 6) +
      `<clipPath id="jm"><path d="M752 ${y + 22}H818Q828 ${y + 22} 830 ${y + 34}L838 ${y + 114}Q838 ${y + 126} 826 ${y + 126}H752z"/></clipPath>` +
      `<g clip-path="url(#jm)">${r(740, y + 10, 110, 124, CLARO)}<svg x="744" y="${y + 30}" width="96" height="104" viewBox="0 0 240 260">${pessoa('tita', 'om')}</svg></g>` +
      r(40, 206, 590, 12, '#fff') +
      r(828, 214, 24, 16, '#fff', 6) +
      r(8, 212, 12, 22, TINTA, 4) +
      r(6, 244, 850, 12, TINTA, 6) +
      // CASA, on the sign.
      r(740, y - 24, 104, 32, TINTA, 8) +
      l('M768 48q-3-3-7-3-7 0-7 9t7 9q4 0 7-3M775 63l6-18 6 18M777 57h8M806 48q-3-3-6-3-6 0-6 4 0 3 6 5t6 5q0 4-6 4-4 0-6-3M813 63l6-18 6 18M815 57h8', 3.6, '#fff') +
      roda(158) +
      roda(590)
  );
}

/** Both change only with a new version of the site. */
export const servir = (desenho: string) => new Response(desenho, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
