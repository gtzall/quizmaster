'use client';

import Link from 'next/link';
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { Character } from '@/components/cast';
import { PenCircle } from '@/components/quiz/PenMarks';
import { colourOf, printOn } from '@/lib/client/cast';
import { reducedMotion } from '@/lib/client/cor';
import type { Placed } from '@/lib/game/ranking';
import s from './pencils.module.css';

/** Characters are only drawn near the centre; a long ranking keeps plain pencils at the sides. */
const DRAWN = 7;
const SHORT = 0.16;
/** Heights of the places nobody took yet. */
const EMPTY = [0.3, 0.2, 0.26];

export interface PencilsHandle {
  goTo: (index: number) => void;
}

/**
 * The ranking as standing pencils, one per person, on a native sideways scroller:
 * touch, wheel and inertia come from the browser, and the mouse can drag it too.
 */
export function Pencils({ list, centre, onCentre, vacant, ref }: { list: Placed[]; centre: number; onCentre: (i: number) => void; /** Dashed pencils after the last person. The first can be yours. */ vacant: { name: string; note: string; href: string }[]; ref?: Ref<PencilsHandle> }) {
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  /** Where a glide started here is going. The seats it passes on the way do not count. */
  const aim = useRef<number | null>(null);
  const max = Math.max(1, ...list.map(p => p.points));
  // Always the same order in the page: a node that moves would lose its transition.
  const seats = list.map((p, i) => ({ p, i })).sort((a, b) => (a.p.nick < b.p.nick ? -1 : 1));

  const step = () => railRef.current!.querySelector<HTMLElement>('[data-column]')!.offsetWidth;

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const to = Math.max(0, Math.min(list.length - 1, i));
      const left = to * step();
      if (Math.abs(railRef.current!.scrollLeft - left) > 1) aim.current = to;
      railRef.current!.scrollTo({ left, behavior: smooth && !reducedMotion() ? 'smooth' : 'instant' });
      onCentre(to);
    },
    [list.length, onCentre]
  );
  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  // First paint or a resize: the same person stays in the centre.
  const kept = useRef(centre);
  useEffect(() => {
    kept.current = centre;
  }, [centre]);
  useLayoutEffect(() => {
    const place = () => railRef.current?.scrollTo({ left: kept.current * step(), behavior: 'instant' });
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);

  const onScroll = () => {
    const i = Math.round(railRef.current!.scrollLeft / step());
    if (aim.current !== null) {
      if (aim.current === i) aim.current = null;
      return;
    }
    if (i !== centre && i >= 0 && i < list.length) onCentre(i);
  };

  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: centre + 1, ArrowLeft: centre - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    goTo(to);
  };

  const down = (e: PointerEvent) => {
    aim.current = null;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: railRef.current!.scrollLeft, moved: false };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 5) {
      d.moved = true;
      railRef.current!.setPointerCapture(e.pointerId);
      railRef.current!.dataset.dragging = '';
    }
    if (d.moved) railRef.current!.scrollLeft = d.left - (e.clientX - d.x);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    goTo(Math.round(railRef.current!.scrollLeft / step()));
    // Snapping comes back once the glide has settled.
    window.setTimeout(() => railRef.current && delete railRef.current.dataset.dragging, 420);
  };

  return (
    <div
      ref={railRef}
      className={s.rail}
      role='group'
      aria-roledescription='carrossel'
      aria-label='Lápis do ranking. Use as setas para andar pelas posições.'
      tabIndex={0}
      onScroll={onScroll}
      onWheel={() => (aim.current = null)}
      onKeyDown={onKey}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className={s.track} style={{ '--n': list.length } as React.CSSProperties} aria-hidden='true'>
        {list.map((p, i) => (
          <i key={i} className={s.slot} style={{ '--i': i } as React.CSSProperties} data-centre={i === centre} />
        ))}
        {seats.map(({ p, i }) => (
          <div
            key={p.nick}
            className={s.column}
            data-column
            data-centre={i === centre}
            data-you={p.you}
            style={{ '--i': i, '--h': SHORT + (1 - SHORT) * (p.points / max), '--c': colourOf(p.look), '--print': printOn(colourOf(p.look)), '--away': Math.min(6, Math.abs(i - centre)) } as React.CSSProperties}
            onClick={() => !drag.current?.moved && goTo(i)}
          >
            <div className={s.rise}>
              <div className={s.pencil}>
                {Math.abs(i - centre) <= DRAWN && (
                  <span className={s.rider}>
                    <Character
                      id={p.look}
                      worn={p.worn ?? undefined}
                      state={p.points === 0 ? 'asleep' : i === centre && p.position === 1 ? 'winner' : i === centre ? 'idle' : 'waiting'}
                      look={i === centre ? 'center' : i < centre ? 'right' : 'left'}
                      size={132}
                    />
                  </span>
                )}
                <Tip />
                <span className={s.body}>
                  <b>{p.position}º</b>
                  <span>{p.robot ? 'robô' : p.nick}</span>
                </span>
              </div>
            </div>
            <span className={s.tag}>
              <strong>
                {p.nick}
                {p.you && <PenCircle />}
              </strong>
              <small>
                {p.points.toLocaleString('pt-BR')}
                {p.robot && ', robô'}
              </small>
            </span>
          </div>
        ))}
        {vacant.map((v, i) => (
          <Link key={v.name} href={v.href} tabIndex={-1} draggable={false} className={`${s.column} ${s.vacant}`} style={{ '--i': list.length + i, '--h': EMPTY[i % EMPTY.length], '--away': 3 + i } as React.CSSProperties}>
            <span className={s.rise}>
              <span className={s.pencil}>
                <Tip />
                <span className={s.body} />
              </span>
            </span>
            <span className={s.tag}>
              <strong>{v.name}</strong>
              <small>{v.note}</small>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Tip() {
  return (
    <svg className={s.tip} viewBox='0 0 100 84' preserveAspectRatio='none'>
      <path className={s.wood} d='M50 2 98 84H2Z' />
      <path className={s.lead} d='M50 2 64.6 27q-7 5-14.6 0-7.6 5-14.6 0Z' />
      <path className={s.paint} d='M2 84V72q8-15 16 0 8 13 16 0 8-16 16-1 8 14 16 1 8-15 16 0 8 13 16 0V84Z' />
    </svg>
  );
}
