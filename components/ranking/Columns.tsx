'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { Character, type BadgeId, type CharacterId, type CharacterState } from '@/components/cast';
import { paint } from '@/lib/client/cast';
import { calm } from '@/lib/client/motion';
import s from './columns.module.css';

export interface Seat {
  /** Nickname: the same person keeps the same column when the order changes. */
  key: string;
  name: string;
  look: CharacterId;
  worn?: BadgeId | null;
  /** Null for a place nobody took yet. */
  position: number | null;
  hits: number;
  you?: boolean;
  robot?: boolean;
  /** What to say in place of the hits, on an empty place. */
  note?: string;
  state?: CharacterState;
}

/** Characters are only drawn this close to the middle. */
const DRAWN = 7;

export interface ColumnsHandle {
  goTo: (i: number) => void;
}

/**
 * The ranking: last on the left, first on the right, whoever is `centre` in the
 * middle. Heights compare the people in sight, so a gap of three answers shows
 * even when the leader is far away; the numbers say the real distance. The busts
 * are a layer of their own behind every column, with a looser spring: they ride.
 */
export function Columns({ seats, centre, onCentre, label, ref, className = '' }: { seats: Seat[]; centre: number; onCentre?: (i: number) => void; label: string; ref?: Ref<ColumnsHandle>; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; at: number; from: number; moved: boolean; v: number; last: number } | null>(null);
  const [held, setHeld] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  /** How many columns the width holds, which the CSS decides. Always odd. */
  const fits = () => Number(getComputedStyle(track.current!).getPropertyValue('--fit')) || 3;
  const step = () => (few ? track.current!.firstElementChild!.clientWidth * 1.22 : box.current!.clientWidth / fits());
  const put = (at: number) => box.current!.style.setProperty('--at', String(at));
  /** The first paint guesses a phone. */
  const [fit, setFit] = useState(3);
  const n = seats.length;
  const few = n < fit;
  /** Nobody stands beside an empty space: at the ends the group moves over. */
  const half = Math.min((n - 1) / 2, (fit - 1) / 2);
  const rest = (i: number) => Math.max(half, Math.min(n - 1 - half, i));

  useEffect(() => {
    const measure = () => setFit(fits());
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  useEffect(() => {
    if (!drag.current) put(rest(centre));
  });

  const goTo = useCallback((i: number) => onCentre?.(Math.max(0, Math.min(seats.length - 1, i))), [onCentre, seats.length]);
  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  const near = seats.filter((p, i) => Math.abs(i - rest(centre)) <= Math.max(2, fit / 2) && p.position !== null);
  const top = Math.max(1, ...near.map(p => p.hits));
  const low = Math.min(top, ...near.map(p => p.hits));
  const heightOf = (p: Seat) => {
    if (p.position === null) return 0.42;
    // A tie is a tie: everyone level, a little under the top.
    if (top === low) return 0.86;
    return Math.max(0.5, Math.min(1.12, 0.66 + 0.34 * ((p.hits - low) / (top - low))));
  };

  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: centre + 1, ArrowUp: centre + 1, ArrowLeft: centre - 1, ArrowDown: centre - 1, Home: 0, End: seats.length - 1 }[e.key];
    if (to === undefined || !onCentre) return;
    e.preventDefault();
    goTo(to);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !onCentre) return;
    const at = rest(centre);
    drag.current = { x: e.clientX, at, from: at, moved: false, v: 0, last: e.clientX };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true;
      box.current!.setPointerCapture(e.pointerId);
      setHeld(true);
    }
    d.v = d.v * 0.6 + (e.clientX - d.last) * 0.4;
    d.last = e.clientX;
    const free = d.from - (e.clientX - d.x) / step();
    // Past the ends it pulls back.
    const end = seats.length - 1;
    d.at = free < 0 ? free * 0.3 : free > end ? end + (free - end) * 0.3 : free;
    put(d.at);
    const i = Math.max(0, Math.min(end, Math.round(d.at)));
    if (i !== centre) onCentre?.(i);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setHeld(false);
    // It keeps going a little, the way it was thrown.
    const to = Math.max(0, Math.min(seats.length - 1, Math.round(d.at - (calm() ? 0 : d.v * 6) / step())));
    put(rest(to));
    onCentre?.(to);
  };

  const at = (i: number, p: Seat) => ({ ...paint(p.look), '--i': i, '--h': heightOf(p), '--far': Math.min(6, Math.abs(i - centre)) }) as CSSProperties;
  // Always the same order in the page: a node that moves would lose its transition.
  const order = seats.map((p, i) => ({ p, i })).sort((a, b) => (a.p.key < b.p.key ? -1 : 1));

  return (
    <div
      ref={box}
      className={`${s.box} ${className}`}
      data-held={held}
      data-few={few}
      style={{ '--n': n } as CSSProperties}
      data-live={!!onCentre}
      role={onCentre ? 'group' : undefined}
      aria-roledescription={onCentre ? 'carrossel' : undefined}
      aria-label={onCentre ? label : undefined}
      aria-hidden={onCentre ? undefined : true}
      tabIndex={onCentre ? 0 : undefined}
      onKeyDown={onKey}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div ref={track} className={s.track} aria-hidden='true'>
        {order.map(({ p, i }) =>
          Math.abs(i - centre) <= DRAWN ? (
            <div key={p.key} className={s.rider} data-centre={i === centre} data-far={Math.abs(i - centre) > 3 || undefined} data-empty={p.position === null} style={at(i, p)}>
              <Character
                id={p.look}
                worn={p.worn}
                size='100%'
                state={p.state ?? (p.position === null ? 'asleep' : p.position === 1 && i === centre ? 'winner' : 'idle')}
                // Everyone keeps an eye on the one in the middle; the middle looks at the next one up.
                look={{ x: i === centre ? 0.5 : i < centre ? 0.75 : -0.75, y: i === centre ? -0.25 : 0.15 }}
              />
            </div>
          ) : null
        )}
      </div>
      <div className={s.track} aria-hidden='true'>
        {order.map(({ p, i }) => (
          <div key={p.key} className={s.column} data-centre={i === centre} data-you={p.you} data-empty={p.position === null} style={at(i, p)} onClick={() => !drag.current && goTo(i)}>
            <span className={s.name}>{p.name}</span>
            {p.position !== null && <b>{p.position}</b>}
            <small>{p.note ?? (p.hits === 1 ? '1 acerto' : `${p.hits.toLocaleString('pt-BR')} acertos`)}</small>
            {p.robot && <em>robô</em>}
          </div>
        ))}
      </div>
    </div>
  );
}
