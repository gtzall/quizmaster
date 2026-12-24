'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { calm } from '@/lib/client/motion';
import { Icon } from './Icon';
import s from './crescer.module.css';

const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const entre = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** One entry of the history while something is open, so the Back key closes it. */
let vez = 0;

/**
 * A card that grows from its place into a panel, and goes back into it. One number says how open it is: a
 * spring moves it, and the finger takes it over at any moment, in either direction.
 */
export function Crescer({ de, label, onFechou, children }: { de: HTMLElement; label: string; onFechou: () => void; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const veu = useRef<HTMLDivElement>(null);
  const fim = useRef(onFechou);
  useEffect(() => {
    fim.current = onFechou;
  });
  const recolher = useRef<() => void>(() => undefined);
  const fechar = useCallback(() => (history.state?.qmAberto ? history.back() : recolher.current()), []);

  useEffect(() => {
    const d = dialogo.current!;
    const el = painel.current!;
    const dentro = conteudo.current!;
    const meu = ++vez;
    const foco = document.activeElement as HTMLElement | null;
    d.showModal();
    if (!history.state?.qmAberto) history.pushState({ qmAberto: true }, '');

    // The card itself is the first frame: a copy of it covers the panel and fades as it grows.
    const copia = de.cloneNode(true) as HTMLElement;
    copia.removeAttribute('id');
    copia.inert = true;
    const a0 = de.getBoundingClientRect();
    /** Where the card is. Taken off the page meanwhile, its last place. */
    let lugar = a0;
    Object.assign(copia.style, { width: `${a0.width}px`, height: `${a0.height}px`, position: 'relative', transform: 'none' });
    copia.style.setProperty('--c', getComputedStyle(de).getPropertyValue('--c'));
    capa.current!.replaceChildren(copia);
    de.toggleAttribute('data-fora', true);

    const raio = parseFloat(getComputedStyle(el).borderRadius) || 34;
    let p = 0;
    let v = 0;
    let alvo = 1;
    let [ox, oy, vx, vy] = [0, 0, 0, 0];
    let quadro = 0;
    let antes = 0;
    let preso: { x: number; y: number; p: number; ox: number; oy: number; ly: number; lt: number; vel: number } | null = null;

    const pintar = () => {
      if (de.isConnected) lugar = de.getBoundingClientRect();
      const a = lugar;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const [bx, by] = [el.offsetLeft, el.offsetTop];
      const escala = Math.max(0.05, mix(a.width / w, 1, p));
      const alto = entre(mix(a.height, h, p) / escala, 40, h);
      el.style.transform = `translate(${mix(a.left, bx, p) - bx + ox}px, ${mix(a.top, by, p) - by + oy}px) scale(${escala})`;
      el.style.clipPath = `inset(0 0 ${h - alto}px round ${raio / escala}px)`;
      capa.current!.style.transform = `scale(${w / a0.width})`;
      capa.current!.style.opacity = String(1 - entre((p - 0.12) / 0.38));
      dentro.style.opacity = String(entre((p - 0.3) / 0.4));
      veu.current!.style.opacity = String(entre(p));
    };
    const acabou = () => {
      de.toggleAttribute('data-fora', false);
      d.close();
      // With less motion the visibility itself takes an instant to change, and what is hidden takes no focus.
      setTimeout(() => document.activeElement === document.body && foco?.focus({ preventScroll: true }), 40);
      fim.current();
    };
    /** At rest it is a plain panel: sharp text, no clipping. */
    const assentar = () => {
      el.style.transform = el.style.clipPath = '';
      capa.current!.style.visibility = 'hidden';
    };
    const passo = (t: number) => {
      const dt = Math.min(0.032, (t - (antes || t - 16)) / 1000);
      antes = t;
      // Two half steps: the spring stays calm on a slow phone.
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        v += (-330 * (p - alvo) - 33 * v) * h;
        p += v * h;
        vx += (-330 * ox - 33 * vx) * h;
        ox += vx * h;
        vy += (-330 * oy - 33 * vy) * h;
        oy += vy * h;
      }
      const parado = Math.abs(p - alvo) < 0.002 && Math.abs(v) < 0.02 && Math.abs(ox) + Math.abs(oy) < 0.5;
      if (parado) [p, v, ox, oy, vx, vy] = [alvo, 0, 0, 0, 0, 0];
      pintar();
      quadro = parado ? 0 : requestAnimationFrame(passo);
      if (parado) {
        antes = 0;
        if (alvo === 0) acabou();
        else assentar();
      }
    };
    const andar = () => {
      capa.current!.style.visibility = '';
      if (calm()) {
        [p, v, ox, oy, vx, vy] = [alvo, 0, 0, 0, 0, 0];
        pintar();
        return alvo ? assentar() : acabou();
      }
      quadro ||= requestAnimationFrame(passo);
    };
    recolher.current = () => {
      alvo = 0;
      andar();
    };
    pintar();
    andar();

    const pegar = (x: number, y: number) => {
      cancelAnimationFrame(quadro);
      quadro = antes = 0;
      preso = { x, y, p, ox, oy, ly: y, lt: performance.now(), vel: 0 };
      capa.current!.style.visibility = '';
      d.dataset.preso = '';
    };
    const levar = (x: number, y: number) => {
      const c = preso!;
      const agora = performance.now();
      if (agora > c.lt) c.vel = c.vel * 0.5 + ((y - c.ly) / (agora - c.lt)) * 0.5;
      [c.ly, c.lt] = [y, agora];
      const dy = y - c.y;
      p = entre(c.p - Math.max(0, dy) / (innerHeight * 1.1), 0.25, 1);
      ox = c.ox + (x - c.x) * 0.9;
      // Up it resists; down it stays under the finger.
      oy = c.oy + (dy < 0 ? dy * 0.18 : dy * 0.82);
      pintar();
    };
    const soltar = () => {
      const c = preso!;
      preso = null;
      delete d.dataset.preso;
      const dy = c.ly - c.y;
      vy = c.vel * 1000 * 0.5;
      if ((dy > 110 && c.vel > -0.2) || (dy > 20 && c.vel > 0.55)) return fechar();
      alvo = 1;
      andar();
    };

    // Touch: pulling down from the top of the text takes the panel. Anywhere else the text scrolls.
    let toque: { x: number; y: number } | null = null;
    const tocou = (e: TouchEvent) => {
      toque = e.touches.length === 1 && dentro.scrollTop <= 0 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const moveu = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!preso && toque) {
        const [dx, dy] = [t.clientX - toque.x, t.clientY - toque.y];
        if (dy < -6 || Math.abs(dx) > 14) toque = null;
        else if (dy > 7 && dy > Math.abs(dx)) pegar(t.clientX, t.clientY);
      }
      if (!preso) return;
      e.preventDefault();
      levar(t.clientX, t.clientY);
    };
    const largou = () => {
      toque = null;
      if (preso) soltar();
    };
    // Mouse: the strip on top is the handle.
    const alca = el.querySelector<HTMLElement>('[data-alca]')!;
    const desceu = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button) return;
      alca.setPointerCapture(e.pointerId);
      pegar(e.clientX, e.clientY);
    };
    const arrastou = (e: PointerEvent) => e.pointerType !== 'touch' && preso && levar(e.clientX, e.clientY);
    const ergueu = (e: PointerEvent) => e.pointerType !== 'touch' && preso && soltar();
    const voltou = () => recolher.current();
    el.addEventListener('touchstart', tocou, { passive: true });
    el.addEventListener('touchmove', moveu, { passive: false });
    el.addEventListener('touchend', largou);
    el.addEventListener('touchcancel', largou);
    alca.addEventListener('pointerdown', desceu);
    alca.addEventListener('pointermove', arrastou);
    alca.addEventListener('pointerup', ergueu);
    alca.addEventListener('pointercancel', ergueu);
    addEventListener('popstate', voltou);
    return () => {
      cancelAnimationFrame(quadro);
      removeEventListener('popstate', voltou);
      de.toggleAttribute('data-fora', false);
      // Left for a round or by mistake: the entry of the open card does not stay behind.
      setTimeout(() => vez === meu && history.state?.qmAberto && history.back());
    };
  }, [de, fechar]);

  return (
    <dialog
      ref={dialogo}
      className={s.fundo}
      aria-label={label}
      onCancel={e => {
        e.preventDefault();
        fechar();
      }}
    >
      <div ref={veu} className={s.veu} onClick={fechar} />
      <div ref={painel} className={s.painel}>
        <div ref={conteudo} className={s.conteudo}>
          {children}
        </div>
        <div className={s.alca} data-alca aria-hidden='true' />
        <button type='button' className={s.fechar} aria-label='Fechar' onClick={fechar}>
          <Icon name='fechar' size={20} />
        </button>
        <div ref={capa} className={s.capa} aria-hidden='true' />
      </div>
    </dialog>
  );
}
