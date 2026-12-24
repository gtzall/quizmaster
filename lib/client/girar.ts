import type { Material } from '@/components/cast/data';
import { calm } from './motion';

/** What each material does when it is flicked: metal spins, glass rings, felt flops and wax hardly moves. */
const JEITO: Record<Material, { quadros: Keyframe[]; ms: number }> = {
  aco: {
    ms: 1300,
    quadros: [
      { transform: 'none', easing: 'cubic-bezier(.4,0,.8,.4)' },
      { transform: 'rotateY(-16deg) scale(.96)', offset: 0.09, easing: 'cubic-bezier(.15,.5,.25,1)' },
      { transform: 'rotateY(736deg) scale(1.02)', offset: 0.8, easing: 'ease-in-out' },
      { transform: 'rotateY(720deg)' },
    ],
  },
  esmalte: {
    ms: 1000,
    quadros: [
      { transform: 'none', easing: 'cubic-bezier(.4,0,.8,.4)' },
      { transform: 'rotateY(-14deg) scale(.96)', offset: 0.11, easing: 'cubic-bezier(.2,.5,.25,1)' },
      { transform: 'rotateY(374deg) scale(1.02)', offset: 0.78, easing: 'ease-in-out' },
      { transform: 'rotateY(360deg)' },
    ],
  },
  vidro: {
    ms: 1250,
    quadros: [0, -44, 34, -22, 13, -6, 0].map((g, i) => ({ transform: `rotateY(${g}deg) rotateZ(${g / 9}deg)`, offset: [0, 0.14, 0.34, 0.53, 0.71, 0.87, 1][i], easing: 'ease-in-out' })),
  },
  feltro: {
    ms: 760,
    quadros: [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'rotate(-9deg) skewX(7deg) scale(1.03,.96)', offset: 0.2, easing: 'ease-in-out' },
      { transform: 'rotate(6deg) skewX(-6deg) scale(.98,1.03)', offset: 0.46, easing: 'ease-in-out' },
      { transform: 'rotate(-2.5deg) skewX(2deg)', offset: 0.72, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
  },
  cera: {
    ms: 460,
    quadros: [
      { transform: 'none', easing: 'cubic-bezier(.3,0,.4,1)' },
      { transform: 'translateY(4%) scale(.94) rotate(-2deg)', offset: 0.3, easing: 'cubic-bezier(.3,0,.3,1)' },
      { transform: 'none' },
    ],
  },
};

/** Flicks a medal. A second flick starts from the first frame again. */
export function girar(el: HTMLElement, material: Material) {
  if (calm()) return;
  for (const e of [el, el.querySelector('[data-p="luz"]')]) for (const a of e?.getAnimations() ?? []) if (a.id === 'gira') a.cancel();
  const { quadros, ms } = JEITO[material];
  el.animate(quadros, { duration: ms, id: 'gira' });
  if (material !== 'feltro' && material !== 'cera')
    el.querySelector('[data-p="luz"]')?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(230px)', offset: 0.6 }, { transform: 'translateX(230px)', opacity: 0, offset: 0.61 }, { transform: 'translateX(0)', opacity: 0, offset: 0.62 }, { transform: 'translateX(0)' }], { duration: ms, id: 'gira', easing: 'ease-in-out' });
}
