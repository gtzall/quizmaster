'use client';

import { useEffect, useRef } from 'react';

export type ShapeKind = 'box' | 'torus' | 'sphere' | 'octa';

type Vec = [number, number, number];

// Signed distance functions, unit-ish scale, centred at the origin.
const SDF: Record<ShapeKind, (p: Vec, t: number) => number> = {
  box: ([x, y, z]) => {
    const r = 0.12;
    const qx = Math.abs(x) - 0.62 + r;
    const qy = Math.abs(y) - 0.82 + r;
    const qz = Math.abs(z) - 0.2 + r;
    const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    return out + Math.min(Math.max(qx, qy, qz), 0) - r;
  },
  torus: ([x, y, z]) => Math.hypot(Math.hypot(x, z) - 0.62, y) - 0.27,
  sphere: ([x, y, z], t) =>
    Math.hypot(x, y, z) -
    0.78 -
    0.045 * Math.sin(6 * x + t) * Math.sin(6 * y + t * 0.7) * Math.sin(6 * z),
  octa: ([x, y, z]) =>
    (Math.abs(x) + Math.abs(y) + Math.abs(z) - 1.0) * 0.57735,
};

function rotate([x, y, z]: Vec, ax: number, ay: number): Vec {
  const cy = Math.cos(ay),
    sy = Math.sin(ay);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cx = Math.cos(ax),
    sx = Math.sin(ax);
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}

interface Props {
  kind: ShapeKind;
  /** Dot colour. */
  ink?: string;
  /** Hovering the parent card speeds the shape up and moves the light. */
  active?: boolean;
}

/**
 * A raymarched 3D shape printed as a halftone: one dot per grid cell, dot size
 * from the light that hits the surface. Pauses off screen; static with
 * reduced motion.
 */
export function HalftoneShape({
  kind,
  ink = '#f4efe2',
  active = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const pointer = useRef<[number, number]>([0.35, -0.45]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const sdf = SDF[kind];
    let raf = 0;
    let visible = true;
    let angle = kind === 'box' ? 0.6 : 0;
    let speed = 0.25;
    let last = performance.now();
    let w = 0,
      h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      const cell = w < 260 ? 6 : 7;
      const scale = Math.min(w, h) * 0.42;
      const [px, py] = pointer.current;
      let lx = px * 1.4,
        ly = -py * 1.4,
        lz = 1;
      const ll = Math.hypot(lx, ly, lz);
      lx /= ll;
      ly /= ll;
      lz /= ll;
      const ax = (kind === 'torus' ? 1.05 : 0.45) + Math.sin(angle * 0.6) * 0.25;
      const t = time / 900;

      for (let sy = cell / 2; sy < h; sy += cell) {
        for (let sx = cell / 2; sx < w; sx += cell) {
          const ox = (sx - w / 2) / scale;
          const oy = (sy - h / 2) / scale;
          if (ox * ox + oy * oy > 2.2) continue;
          // Orthographic ray along -z, object rotated instead of the camera.
          let z = 1.6;
          let hit = false;
          let p: Vec = [ox, oy, z];
          for (let i = 0; i < 28; i++) {
            p = rotate([ox, oy, z], ax, angle);
            const d = sdf(p, t);
            if (d < 0.004) {
              hit = true;
              break;
            }
            z -= d;
            if (z < -1.6) break;
          }
          if (!hit) continue;
          const e = 0.01;
          const nx =
            sdf([p[0] + e, p[1], p[2]], t) - sdf([p[0] - e, p[1], p[2]], t);
          const ny =
            sdf([p[0], p[1] + e, p[2]], t) - sdf([p[0], p[1] - e, p[2]], t);
          const nz =
            sdf([p[0], p[1], p[2] + e], t) - sdf([p[0], p[1], p[2] - e], t);
          // Normal back into view space so the light stays put while the shape turns.
          const nl = Math.hypot(nx, ny, nz) || 1;
          const [vx, vy, vz] = inverse([nx / nl, ny / nl, nz / nl], ax, angle);
          const diffuse = Math.max(0, vx * lx + vy * ly + vz * lz);
          const light = 0.12 + 0.88 * diffuse;
          const r = (cell / 2) * Math.min(1, light * 1.05);
          if (r < 0.45) continue;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      const target = activeRef.current ? 1.3 : 0.25;
      speed += (target - speed) * Math.min(1, dt * 4);
      angle += speed * dt;
      draw(now);
      if (visible) raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduce) {
      draw(0);
    } else {
      raf = requestAnimationFrame(loop);
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce) {
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0);
    });
    ro.observe(canvas);

    const card = canvas.closest('[data-halftone-host]') ?? canvas;
    const onMove = (e: Event) => {
      const me = e as PointerEvent;
      const rect = (card as HTMLElement).getBoundingClientRect();
      pointer.current = [
        (me.clientX - rect.left) / rect.width - 0.5,
        (me.clientY - rect.top) / rect.height - 0.5,
      ];
      if (reduce) draw(0);
    };
    card.addEventListener('pointermove', onMove);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      card.removeEventListener('pointermove', onMove);
    };
  }, [kind, ink]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

/** Inverse of rotate(): undo the y then the x rotation. */
function inverse([x, y, z]: Vec, ax: number, ay: number): Vec {
  const cx = Math.cos(-ax),
    sx = Math.sin(-ax);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const cy = Math.cos(-ay),
    sy = Math.sin(-ay);
  return [x * cy + z1 * sy, y1, -x * sy + z1 * cy];
}
