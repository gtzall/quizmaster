/**
 * One pointer listener and one clock for every character on the page: eyes that
 * follow the pointer, blinks, and a glance to the side now and then.
 */
const seen = new Map<HTMLElement, boolean>();
let frame = 0;
let clock = 0;
let px = 0;
let py = 0;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function aim() {
  frame = 0;
  const work = [...seen].filter(([, follow]) => follow).map(([el]) => [el, el.getBoundingClientRect()] as const);
  for (const [el, r] of work) {
    if (r.bottom < 0 || r.top > innerHeight || !r.width) continue;
    // The eyes sit a little under the middle of the drawing.
    el.style.setProperty('--lx', clamp((px - (r.left + r.width / 2)) / (r.width * 1.1)).toFixed(2));
    el.style.setProperty('--ly', clamp((py - (r.top + r.height * 0.44)) / (r.width * 1.1)).toFixed(2));
  }
}

function onMove(e: PointerEvent) {
  px = e.clientX;
  py = e.clientY;
  frame ||= requestAnimationFrame(aim);
}

function tick() {
  clock = window.setTimeout(tick, 500 + Math.random() * 1400);
  if (document.hidden || !seen.size) return;
  const all = [...seen.keys()];
  const el = all[Math.floor(Math.random() * all.length)];
  el.dataset.blink = '';
  setTimeout(() => delete el.dataset.blink, 130);
}

export function watch(el: HTMLElement, follow: boolean): () => void {
  if (calm()) return () => undefined;
  if (!seen.size) {
    addEventListener('pointermove', onMove, { passive: true });
    clock = window.setTimeout(tick, 900);
  }
  seen.set(el, follow);
  return () => {
    seen.delete(el);
    if (seen.size) return;
    removeEventListener('pointermove', onMove);
    clearTimeout(clock);
  };
}
