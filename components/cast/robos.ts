import { K, L, O, P, part, type Drawing, type Kit } from './kit';
import type { RobotId } from './types';

const screw = (x: number, y: number) => O(x, y, 4.5, '#fff', 'opacity=".5"') + L(`M${x - 2} ${y + 2}l4-4`, K, 2, 'opacity=".6"');
const dark = (k: Kit) => k.G('#3a3f58', '#1d2033');

/** The three rivals. Machines, and meant to look like machines, in the same light as the class. */
export const ROBOS: Record<RobotId, Drawing> = {
  // An old television that never got fixed.
  tilt: k => {
    const [shell, g1] = k.G('#a9dcf8', '#5aa9da');
    const [glass, g2] = dark(k);
    const [coat, g3] = k.G('#f4f6fb', '#ccd3e4');
    const HEAD = 'M74 52h92c14 0 22 8 23 22l3 66c1 15-8 25-23 25H71c-15 0-24-10-23-25l3-66c1-14 9-22 23-22z';
    return {
      body:
        g3 +
        P('M98 160h44v44H98z', '#5b6c8c') +
        L('M100 174h40M100 186h40', '#2f3a55', 5) +
        P('M38 262c2-42 28-60 82-60s80 18 82 60z', coat) +
        P('M150 206c36 6 50 26 52 56h-46z', '#a9b3cc', 'opacity=".55"') +
        `<rect x="140" y="226" width="34" height="22" rx="6" fill="#3a3f58"/>` +
        L('M147 238l5-5 5 6 9-8', '#7df0c8', 3.5) +
        P('M120 214l-30-13c-5-2-9 1-9 6v18c0 5 4 8 9 6zM120 214l30-13c5-2 9 1 9 6v18c0 5-4 8-9 6z', '#ff5a46') +
        P('M120 214l30-13c5-2 9 1 9 6v18c0 5-4 8-9 6z', '#c93427') +
        `<rect x="111" y="205" width="18" height="20" rx="6" fill="#ff8a73"/>`,
      head:
        g1 +
        g2 +
        part('hair', 92, 54, L('M92 56L76 28l12-8', '#5b6c8c', 6) + O(90, 18, 9, '#ff5a46') + O(87, 15, 3, '#fff', 'opacity=".7"')) +
        L('M150 56l6-22', '#5b6c8c', 6) +
        O(157, 30, 6, '#5b6c8c') +
        `<rect x="36" y="92" width="18" height="38" rx="8" fill="#ff8a73"/><rect x="186" y="92" width="18" height="38" rx="8" fill="#c93427"/>` +
        P(HEAD, shell) +
        k.clip(HEAD, P('M160 40c30 40 30 100-20 130h70V40z', '#2f7fb4', 'opacity=".4"') + P('M56 60c10-8 30-10 50-9-20 4-40 14-48 34z', '#fff', 'opacity=".6"')) +
        `<rect x="63" y="68" width="114" height="80" rx="24" fill="${glass}"/>` +
        P('M76 78c8-5 20-6 32-6-14 4-28 12-34 26-4-8-3-16 2-20z', '#fff', 'opacity=".16"') +
        k.E(95, 102, 17, 17, { iris: '#3aa6e0', lx: 0.1, lid: 0.02, side: -1, lash: 0, skin: '#2f344b', line: '#a9dcf8' }) +
        k.E(147, 104, 13, 14, { iris: '#3aa6e0', lx: 0.1, lid: 0.02, lash: 0, skin: '#2a2e44', line: '#a9dcf8' }) +
        k.mouths(
          L('M102 132q5-6 10 0t10 0 10 0 8-2', '#7df0c8', 4.5),
          { y: 132 },
          { happy: P('M100 126h40c-1 11-9 16-20 16s-19-5-20-16z', '#7df0c8'), sad: L('M104 138q16-12 32 0', '#7df0c8', 4.5), oh: `<circle cx="120" cy="132" r="6" fill="none" stroke="#7df0c8" stroke-width="4.500"/>` }
        ) +
        `<g transform="rotate(38 172 66)"><rect x="152" y="59" width="40" height="13" rx="4" fill="#ffe3cf"/><rect x="152" y="59" width="40" height="13" rx="4" fill="#ffc7a6" opacity=".5"/></g><g transform="rotate(-42 172 66)"><rect x="154" y="59" width="36" height="13" rx="4" fill="#ffe3cf"/></g>` +
        screw(62, 154) +
        screw(178, 154),
    };
  },

  // Built from good parts, plays to win and says "boa".
  chip: k => {
    const [shell, g1] = k.G('#c3ea7d', '#7fbb3b');
    const [glass, g2] = dark(k);
    const [vest, g3] = k.G('#3b3f55', '#1f2233');
    const HEAD = 'M58 112c0-40 24-62 62-62s62 22 62 62c0 36-22 58-62 58s-62-22-62-58z';
    return {
      body:
        g3 +
        P('M96 158h48v44H96z', '#8a90a6') +
        L('M98 172h44M98 184h44', '#4a4f66', 5) +
        P('M36 262c2-44 30-62 84-62s82 18 84 62z', vest) +
        P('M36 262c2-30 14-48 36-57l8 57zM204 262c-2-30-14-48-36-57l-8 57z', '#9bd14b') +
        P('M168 205c22 9 34 27 36 57h-44z', '#5f9428', 'opacity=".6"') +
        L('M84 204c8 20 64 20 72 0', '#9bd14b', 9) +
        O(120, 240, 13, '#fff') +
        P('M113 240l5 6 9-11', 'none', 'stroke="#1f2233" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"'),
      head:
        g1 +
        g2 +
        part('hair', 120, 50, L('M120 52V26', '#5f6a80', 7) + P('M106 26c0-9 6-15 14-15s14 6 14 15z', '#ff5a46') + P('M110 22c1-5 4-8 9-8-3 3-5 5-5 8z', '#fff', 'opacity=".7"')) +
        `<rect x="38" y="90" width="26" height="46" rx="12" fill="#5f6a80"/><rect x="176" y="90" width="26" height="46" rx="12" fill="#434a60"/>` +
        O(50, 113, 7, '#9bd14b') +
        O(190, 113, 7, '#7fbb3b') +
        P(HEAD, shell) +
        k.clip(HEAD, P('M158 40c40 50 26 110-34 134h90V40z', '#4f8a1e', 'opacity=".4"') + P('M72 74c8-12 22-18 38-19-14 7-24 16-30 30-6-1-9-5-8-11z', '#fff', 'opacity=".6"')) +
        P('M68 102c0-16 10-22 24-22h56c14 0 24 6 24 22 0 18-10 28-26 28H94c-16 0-26-10-26-28z', glass) +
        P('M78 92c4-6 10-7 20-7-8 4-14 10-16 20-5-3-6-8-4-13z', '#fff', 'opacity=".18"') +
        k.E(96, 106, 16, 14, { iris: '#7fbb3b', lx: 0.3, lid: 0.2, side: -1, skin: '#343950', line: '#c3ea7d' }) +
        k.E(146, 106, 16, 14, { iris: '#7fbb3b', lx: 0.3, lid: 0.2, skin: '#2b2f45', line: '#c3ea7d' }) +
        k.mouths(
          P('M102 143h36c4 0 6 3 5 7-2 7-7 9-13 9h-20c-6 0-11-2-13-9-1-4 1-7 5-7z', '#2b3b1a') + L('M111 144v14M120 144v15M129 144v14', '#9bd14b', 3),
          { y: 150 },
          {
            happy: P('M98 140h44c1 15-9 23-22 23s-23-8-22-23z', '#2b3b1a') + P('M100 141h40l-1 7h-38z', '#fff'),
            sad: L('M104 157q16-12 32 0', '#2b3b1a', 5),
            oh: `<ellipse cx="120" cy="150" rx="7" ry="8" fill="#2b3b1a"/>`,
          }
        ),
    };
  },

  // The hard one. Dressed for it.
  tita: k => {
    const [shell, g1] = k.G('#6d6885', '#2f2b40');
    const [suit, g2] = k.G('#2a2636', '#131019');
    const [cape, g3] = k.G('#e0455a', '#9c1f33');
    const HEAD = 'M66 74l22-22h64l22 22 6 46-20 38-22 14h-36l-22-14-20-38z';
    return {
      body:
        g2 +
        g3 +
        P('M62 262L40 176c18 2 38 12 52 30h56c14-18 34-28 52-30l-22 86z', cape) +
        P('M94 162h52v40H94z', '#1b1825') +
        L('M98 178h44M98 190h44', '#5b566f', 4) +
        P('M40 262c4-40 28-56 80-56s76 16 80 56z', suit) +
        P('M96 208l24 26 24-26 10 6-34 48-34-48z', '#f4f1f8') +
        P('M120 234l-7 8 5 20h4l5-20z', '#e0455a') +
        P('M96 206l-14 8 24 48h14zM144 206l14 8-24 48h-14z', '#3a3549'),
      head:
        g1 +
        part('ear', 78, 66, P('M80 66C62 56 54 36 58 14c10 16 22 26 40 36z', '#e0455a') + P('M80 60C68 52 61 40 60 26c8 12 16 20 28 26z', '#ff8a94', 'opacity=".6"'), 'data-side="-1"') +
        part('ear', 162, 66, P('M160 66c18-10 26-30 22-52-10 16-22 26-40 36z', '#b02a40'), 'data-side="1"') +
        P(HEAD, shell, `stroke="${shell}" stroke-width="10" stroke-linejoin="round"`) +
        k.clip('M61 70l25-23h68l25 23 7 50-22 42-24 15h-40l-24-15-22-42z', P('M150 40l40 80-60 62h80V40z', '#100d18', 'opacity=".4"') + P('M88 50h64l-20 34h-24z', '#fff', 'opacity=".1"') + P('M66 76l22-22h20c-18 8-30 20-38 44z', '#fff', 'opacity=".22"')) +
        L('M120 52v26', '#15121d', 4) +
        P('M70 92l44 12v12c-8 10-34 8-42-4zM170 92l-44 12v12c8 10 34 8 42-4z', '#15121d') +
        k.E(95, 109, 16, 11, { iris: '#ff4d63', lx: 0.3, lid: 0.3, side: -1, skin: '#2a2636', white: '#ffe4e6', line: '#ff8a94', lash: 0 }) +
        k.E(145, 109, 16, 11, { iris: '#ff4d63', lx: 0.3, lid: 0.3, skin: '#221e2d', white: '#ffe4e6', line: '#ff8a94', lash: 0 }) +
        k.brow(-1, 93, 93, P('M68 84l48 14-2 8-46-12z', '#8b86a3')) +
        k.brow(1, 147, 93, P('M172 84l-48 14 2 8 46-12z', '#5b566f')) +
        P('M88 136l12-6h40l12 6-8 24-14 10h-20l-14-10z', '#4a4560') +
        P('M120 130h20l12 6-8 24-14 10h-10z', '#332f45') +
        k.mouths(
          L('M103 150c12 5 26 3 34-5', '#ff8a94', 4.5),
          { y: 150 },
          { happy: P('M100 143h40c-1 13-9 19-20 19s-19-6-20-19z', '#15121d') + P('M102 144h36l-4 8-5-4-5 5-4-5-4 5-5-5-5 4z', '#fff'), sad: L('M105 156q15-11 30 0', '#ff8a94', 4.5), oh: L('M110 151h20', '#ff8a94', 5) }
        ) +
        screw(76, 128) +
        screw(164, 128),
    };
  },
};
