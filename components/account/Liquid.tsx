'use client';

import { useEffect, useRef, useState } from 'react';
import { calm } from '@/lib/client/motion';
import s from './door.module.css';

/** Points along an edge, from one end of the screen to the other, a little past both. */
const N = 7;
const AT = Array.from({ length: N }, (_, i) => -8 + (i * 116) / (N - 1));
/** Resting edges, in percent. An edge that is off the screen is a straight line. */
const RIGHT = [58, 55, 51, 52, 56, 58, 55];
const LEFT = RIGHT.map(x => 100 - x);
const HILL = [34, 16, 9, 20, 38, 50, 54];
const REST = {
  /** Side to side: the shape is between its left and its right edge. */
  wide: [
    [Array<number>(N).fill(-14), RIGHT],
    [LEFT, Array<number>(N).fill(114)],
  ],
  /** On a phone it is a hill behind the class, and the hill changes side. */
  tall: [[HILL], [[...HILL].reverse()]],
};
type Kind = keyof typeof REST;

/** A smooth line through the points (Catmull-Rom). */
function curve(p: [number, number][]): string {
  let d = '';
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    const n = (v: number) => v.toFixed(2);
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}
function shape(kind: Kind, edges: number[][], grow = 0): string {
  if (kind === 'tall') {
    const p = AT.map((x, i): [number, number] => [x, edges[0][i] - grow * 2]);
    return `M${p[0].join(' ')}${curve(p)}L108 120L-8 120Z`;
  }
  const right = AT.map((y, i): [number, number] => [edges[1][i] + grow, y]);
  const left = AT.map((y, i): [number, number] => [edges[0][i] - grow, y]).reverse();
  return `M${right[0].join(' ')}${curve(right)}L${left[0].join(' ')}${curve(left)}Z`;
}

/** Two layers: the second is paler, softer and always a little late. */
const LAYERS = [
  { stiff: 0.55, grow: 2.4 },
  { stiff: 1, grow: 0 },
];

/**
 * The coloured shape behind the class. Each point of its edge hangs on its own
 * spring, so when it crosses the screen the front runs ahead, the back is
 * dragged along and the edge sloshes before it rests. `jolt` shakes it.
 */
export function Liquid({ kind, side, jolt }: { kind: Kind; side: 0 | 1; jolt: number }) {
  /** React draws the first shape only; after that the springs own the paths. */
  const [start] = useState(side);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const sim = useRef(LAYERS.map(() => ({ at: REST[kind][side].map(e => [...e]), v: REST[kind][side].map(e => e.map(() => 0)) })));
  const first = useRef(side);
  const shaken = useRef(jolt);

  useEffect(() => {
    const goal = REST[kind][side];
    const crossing = first.current !== side;
    if (!crossing && shaken.current === jolt) return;
    if (shaken.current !== jolt) for (const l of sim.current) l.v = l.v.map(e => e.map((v, i) => v + 90 * Math.sin(i * 1.9 + 1)));
    first.current = side;
    shaken.current = jolt;
    const draw = () => LAYERS.forEach((l, k) => paths.current[k]?.setAttribute('d', shape(kind, sim.current[k].at, l.grow)));
    if (calm()) {
      sim.current = LAYERS.map(() => ({ at: goal.map(e => [...e]), v: goal.map(e => e.map(() => 0)) }));
      return draw();
    }
    let frame = 0;
    let before = 0;
    let time = 0;
    // The edge at the back leaves later, so the shape stretches on the way.
    const back = side === 1 ? 0 : 1;
    const step = (dt: number) => {
      let moving = false;
      sim.current.forEach((l, k) =>
        l.at.forEach((edge, e) =>
          edge.forEach((x, i) => {
            const wait = crossing ? (kind === 'wide' && e === back ? 0.13 : 0) + Math.abs(i - 2.4) * 0.032 : 0;
            const target = time < wait ? x : goal[e][i];
            const stiff = LAYERS[k].stiff * (64 + 16 * Math.cos(i * 1.3 + e));
            l.v[e][i] += (stiff * (target - x) - 2 * 0.56 * Math.sqrt(stiff) * l.v[e][i]) * dt;
            edge[i] = x + l.v[e][i] * dt;
            if (time < wait || Math.abs(goal[e][i] - edge[i]) > 0.05 || Math.abs(l.v[e][i]) > 0.2) moving = true;
          })
        )
      );
      time += dt;
      return moving;
    };
    const run = (now: number) => {
      // A tab that was away does not jump.
      let left = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
      before = now;
      let moving = true;
      for (; left > 0; left -= 0.008) moving = step(Math.min(0.008, left));
      draw();
      if (moving) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [jolt, kind, side]);

  return (
    <svg className={s.liquid} data-kind={kind} viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>
      {LAYERS.map((l, k) => (
        <path key={k} ref={el => void (paths.current[k] = el)} d={shape(kind, REST[kind][start], l.grow)} />
      ))}
    </svg>
  );
}
