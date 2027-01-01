'use client';

import { useCallback, useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { Icon } from './Icon';
import s from './ui.module.css';

/** Where the last press happened, so a sheet grows out of what was tapped. */
let pressed: { x: number; y: number } | null = null;
if (typeof window !== 'undefined')
  addEventListener(
    'click',
    e => {
      const r = (e.target as Element).closest?.('button, a, label')?.getBoundingClientRect();
      pressed = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
    },
    true
  );

/** A white sheet over the page: from the bottom on a phone, from the button on a desktop. Drag the handle to send it back. */
export function Sheet({ open, onClose, label, children, tall = false }: { open: boolean; onClose: () => void; label: string; children: ReactNode; tall?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ y: number; at: number } | null>(null);

  useEffect(() => {
    const el = ref.current!;
    if (open === el.open) return;
    if (!open) return el.close();
    el.style.removeProperty('--drag');
    if (pressed) {
      el.style.setProperty('--from-x', `${pressed.x - innerWidth / 2}px`);
      el.style.setProperty('--from-y', `${pressed.y - innerHeight / 2}px`);
    }
    el.showModal();
  }, [open]);

  const down = useCallback((e: PointerEvent<HTMLElement>) => {
    drag.current = { y: e.clientY, at: e.timeStamp };
    e.currentTarget.setPointerCapture(e.pointerId);
    ref.current!.dataset.dragging = '';
  }, []);
  const move = (e: PointerEvent) => {
    if (drag.current) ref.current!.style.setProperty('--drag', `${Math.max(0, e.clientY - drag.current.y)}px`);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    delete ref.current!.dataset.dragging;
    const by = e.clientY - d.y;
    // A short flick counts as much as a long pull.
    if (by > 120 || (by > 24 && by / (e.timeStamp - d.at) > 0.5)) onClose();
    else ref.current!.style.removeProperty('--drag');
  };

  return (
    <dialog
      ref={ref}
      className={s.sheet}
      data-tall={tall}
      aria-label={label}
      onClose={e => e.target === e.currentTarget && open && onClose()}
      onCancel={e => {
        // React also brings here the one of a sheet opened from inside this one.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className={s.panel}>
        <div className={s.handle} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden='true' />
        <button type='button' className={s.close} aria-label='Fechar' onClick={onClose}>
          <Icon name='fechar' size={20} />
        </button>
        <div className={s.scroll}>{children}</div>
      </div>
    </dialog>
  );
}
