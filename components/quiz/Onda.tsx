'use client';

import { useEffect, useRef } from 'react';
import s from './runner.module.css';

export interface Origem {
  /** Middle of the bubble that was marked, on the screen. */
  x: number;
  y: number;
  /** Another right one in a row: the wave stays around the answer. */
  curta: boolean;
}
const PASSO = 32;
const FAIXA = 170;
const RAIO = 8;
const PERTO = 230;

/** How big a dot is when the wave has gone `frente` far: it swells as the wave comes and shrinks as it leaves. */
export const tamanho = (longe: number, frente: number) => {
  const k = (frente - longe) / FAIXA;
  return k <= 0 || k >= 1 ? 0 : RAIO * Math.sin(Math.PI * k ** 0.7);
};

/**
 * The right answer spreads: the bubble you filled fills the others, once, from there to the corners. It is drawn behind
 * the page, so it passes under the words and the cards, takes no taps and nothing waits for it.
 */
export function Onda({ x, y, curta }: Origem) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const rolou = window.scrollY;
    let quadro = 0;
    const montar = () => {
      const el = ref.current!;
      const [w, h] = [window.innerWidth, window.innerHeight];
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      el.width = w * dpr;
      el.height = h * dpr;
      const c = el.getContext('2d')!;
      c.scale(dpr, dpr);
      // One dot, stamped many times: a path with a thousand arcs is slow to fill.
      const bola = document.createElement('canvas');
      bola.width = bola.height = 32;
      const b = bola.getContext('2d')!;
      b.fillStyle = getComputedStyle(el).color;
      b.arc(16, 16, 16, 0, 7);
      b.fill();

      // The places are counted from the bubble, every other row half a step aside.
      const pontos: [number, number, number][] = [];
      for (let i = Math.floor(-y / PASSO); i * PASSO + y < h + RAIO; i++)
        for (let j = Math.floor(-x / PASSO) - 1; j * PASSO + x < w + RAIO; j++) {
          const [dx, dy] = [(j + (i % 2 ? 0.5 : 0)) * PASSO, i * PASSO];
          const longe = Math.hypot(dx, dy);
          if (longe && (!curta || longe < PERTO)) pontos.push([dx, dy, longe]);
        }
      const fim = FAIXA + (curta ? PERTO : Math.hypot(Math.max(x, w - x), Math.max(y, h - y)));
      const dura = curta ? 420 : 640;
      let comeco = 0;
      quadro = requestAnimationFrame(function passo(agora) {
        comeco ||= agora;
        const t = Math.min(1, (agora - comeco) / dura);
        const frente = fim * (1 - (1 - t) ** 1.6);
        // The page may still be bringing the answers into view.
        const oy = y + rolou - window.scrollY;
        c.clearRect(0, 0, w, h);
        if (t === 1) return;
        for (const [dx, dy, longe] of pontos) {
          const r = tamanho(longe, frente);
          if (r > 0.4) c.drawImage(bola, x + dx - r, oy + dy - r, r * 2, r * 2);
        }
        quadro = requestAnimationFrame(passo);
      });
    };
    // The correction paints first; the wave is set up in the frame after it.
    quadro = requestAnimationFrame(() => (quadro = requestAnimationFrame(montar)));
    return () => cancelAnimationFrame(quadro);
  }, [x, y, curta]);
  return <canvas ref={ref} className={s.onda} aria-hidden='true' data-curta={curta} />;
}
