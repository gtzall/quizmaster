/**
 * Drawing helpers. A drawing is a string of SVG, so React hydrates one node per
 * layer instead of a hundred paths, and a new state never touches the drawing:
 * only the CSS around it moves. Nothing in it comes from a user.
 */
export const K = '#1c1622';

export const P = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const L = (d: string, colour: string, w = 4, extra = '') =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const O = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
/** A named part the stylesheet can move, turning around (x, y). */
export const part = (name: string, x: number, y: number, inner: string, extra = '') => `<g data-p="${name}" style="transform-origin:${x}px ${y}px" ${extra}>${inner}</g>`;
/** Shifts a drawing down, for the faces drawn eleven units too high. */
export const down = (inner: string, by = 11) => `<g transform="translate(0 ${by})">${inner}</g>`;

export interface EyeOptions {
  iris?: string;
  /** Where the drawing looks when nobody says otherwise. */
  lx?: number;
  /** How far the upper lid rests over the eye. */
  lid?: number;
  side?: 1 | -1;
  /** 0 has no line over the eye, 2 adds two lashes. */
  lash?: 0 | 1 | 2;
  skin?: string;
  /** Colour of the closed lid, when `skin` is see-through. */
  shut?: string;
  line?: string;
  slit?: boolean;
  white?: string;
}

export interface MouthOptions {
  x?: number;
  y?: number;
  w?: number;
  ink?: string;
  /** Painted lips: the open mouth gets an outline in this colour. */
  lips?: string;
  teeth?: boolean;
}

/** One kit per drawing on the page: every id starts with that drawing's own. `cut` draws only the silhouette; `still` draws one face, for places the stylesheet does not reach. */
export function kit(uid: string, cut: boolean, still?: 'rest' | 'asleep') {
  let n = 0;
  const id = () => `${uid}${n++}`;

  /** A gradient: its fill and its definition. */
  const G = (a: string, b: string, x2 = 0, y2 = 1): [string, string] => {
    const g = id();
    return [`url(#${g})`, `<linearGradient id="${g}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`];
  };
  const clip = (d: string, inner: string) => {
    if (cut) return '';
    const c = id();
    return `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${inner}</g>`;
  };

  /** An eye with weight: thick upper lid, light at the bottom of the iris, two highlights, and a lid that shuts. */
  const E = (x: number, y: number, w: number, h: number, o: EyeOptions = {}) => {
    if (cut) return '';
    const { iris = '#6b3f22', lx = 0.3, lid = 0.12, side = 1, lash = 1, skin = '#0002', shut = skin, line = K, slit = false, white = '#fff' } = o;
    const d = `M${x - w} ${y + h * 0.1}C${x - w * 0.8} ${y - h * 1.25} ${x + w * 0.8} ${y - h * 1.25} ${x + w} ${y}C${x + w * 0.75} ${y + h * 1.15} ${x - w * 0.75} ${y + h * 1.15} ${x - w} ${y + h * 0.1}z`;
    const cx = x + w * lx;
    const r = Math.min(w, h) * 0.93;
    const pupil = slit ? `<ellipse cx="${cx}" cy="${y}" rx="${r * 0.26}" ry="${r * 0.86}" fill="${K}"/>` : O(cx, y - h * 0.04, r * 0.62, K);
    const ball =
      `<g data-p="iris" style="--w:${w * 0.42}px;--h:${h * 0.34}px;--rest:${(lx / 0.42).toFixed(3)}">` +
      O(cx, y, r, iris) +
      P(`M${cx - r} ${y}a${r} ${r} 0 0 0 ${r * 2} 0z`, '#fff', 'opacity=".28"') +
      pupil +
      O(cx + r * 0.32, y - r * 0.4, r * 0.24, '#fff') +
      O(cx - r * 0.34, y + r * 0.36, r * 0.11, '#fff', 'opacity=".85"') +
      '</g>';
    const top = y - h * (1.02 - lid * 1.4);
    const lashLine =
      L(`M${x - w} ${y + h * 0.1 - h * lid * 1.1}C${x - w * 0.75} ${top} ${x + w * 0.75} ${top} ${x + w} ${y - h * (0.05 + lid * 0.5)}`, line, 4.5) +
      (lash === 2 ? L(`M${x + side * w * 0.98} ${y - h * 0.1}l${side * 8} -6M${x + side * w * 0.8} ${y - h * 0.5}l${side * 7} -7`, K, 3.5) : '');
    return (
      clip(
        d,
        `<rect x="${x - w}" y="${y - h * 1.3}" width="${w * 2}" height="${h * 2.6}" fill="${white}"/>${ball}<rect x="${x - w}" y="${y - h * 1.3}" width="${w * 2}" height="${h * (0.3 + lid * 2)}" fill="${skin}"/>` +
          (still === 'rest' ? '' : `<g data-p="lid" style="--lid:${(h * 2.3).toFixed(1)}px">${P(d, shut, `stroke="${shut}" stroke-width="2"`)}</g>`)
      ) + (still === 'asleep' ? `<g transform="translate(0 ${y + 5}) scale(1 -.5) translate(0 ${-y})">${lashLine}</g>` : still && !lash ? '' : part('lash', x, y, lashLine, lash ? '' : 'data-bare'))
    );
  };

  const brow = (side: 1 | -1, x: number, y: number, inner: string) => (cut ? '' : part('brow', x, y, inner, `data-side="${side}"`));

  /** The mouth of the drawing plus three more in the same hand. The stylesheet shows one at a time. */
  const mouths = (rest: string, { x = 120, y = 146, w = 17, ink = K, lips, teeth = true }: MouthOptions = {}, own: Partial<Record<'happy' | 'sad' | 'oh', string>> = {}) => {
    if (cut) return '';
    if (still) return rest;
    const open = `M${x - w} ${y - 4}c${w * 0.6} 5 ${w * 1.4} 5 ${w * 2} 0 0 15-${w * 0.5} 22-${w} 22s-${w}-7-${w}-22z`;
    const edge = lips ? `stroke="${lips}" stroke-width="5" stroke-linejoin="round"` : '';
    const happy =
      own.happy ??
      P(open, '#5c1a22', edge) + clip(open, `<ellipse cx="${x}" cy="${y + 17}" rx="${w * 0.62}" ry="8" fill="#ff7d86"/>${teeth ? P(`M${x - w} ${y - 6}h${w * 2}v7c-${w * 0.7} 4-${w * 1.3} 4-${w * 2} 0z`, '#fff') : ''}`);
    const sad = own.sad ?? L(`M${x - w * 0.62} ${y + 6}c${w * 0.3}-7 ${w * 0.9}-7 ${w * 1.24} 0`, lips ?? ink, lips ? 6 : 5);
    const oh = own.oh ?? `<ellipse cx="${x}" cy="${y + 3}" rx="${w * 0.36}" ry="${w * 0.44}" fill="#5c1a22" ${edge}/>`;
    return Object.entries({ rest, happy, sad, oh })
      .map(([m, inner]) => part('mouth', x, y, inner, `data-m="${m}"`))
      .join('');
  };

  const FACE = 'M70 100C69 60 92 46 120 46S171 60 170 100C169 138 146 170 120 170S71 138 70 100z';
  const face = (sk: [string, string], sh: string) => {
    const [f, g] = G(...sk);
    return g + P(FACE, f) + clip(FACE, P('M150 30C186 80 178 150 118 182H220V20z', sh, 'opacity=".5"') + P('M70 40H170V72C150 62 92 62 70 80z', sh, 'opacity=".35"'));
  };
  const neck = (sk: string, sh: string) => P('M100 150H140V196C140 206 100 206 100 196z', sk) + P('M100 160C112 176 130 176 140 160V178C128 188 112 186 100 176z', sh, 'opacity=".75"');
  const ear = (x: number, sk: string, sh: string) => `<ellipse cx="${x}" cy="112" rx="12" ry="16" fill="${sk}"/>${L(`M${x - 4} 104q8 6 2 16`, sh, 4)}`;
  const blush = (c: string, o = 0.4) => (cut ? '' : `<ellipse cx="84" cy="130" rx="11" ry="7" fill="${c}" opacity="${o}"/><ellipse cx="156" cy="130" rx="11" ry="7" fill="${c}" opacity="${o}"/>`);
  const freckles = (c: string) => ([[80, 126], [88, 131], [79, 134], [152, 126], [160, 131], [151, 134]] as const).map(([x, y]) => O(x, y, 1.9, c)).join('');
  const nose = (c: string) => L('M121 116c5 6 5 11-3 12', c, 4);

  return { cut, G, clip, E, brow, mouths, face, neck, ear, blush, freckles, nose };
}
export type Kit = ReturnType<typeof kit>;
/** The head turns on the shoulders, so they are two layers. */
export interface Layers {
  body: string;
  head: string;
}
export type Drawing = (k: Kit) => Layers;
