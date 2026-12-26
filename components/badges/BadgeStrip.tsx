'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge, BADGES, type BadgeId } from '@/components/cast';
import { Sheet } from '@/components/ui/Sheet';
import type { OwnView } from '@/lib/server/players';
import s from './badges.module.css';
import { BadgeRoom } from './BadgeRoom';

/** Earned first, then the ones still to earn. */
export const inOrder = (got: OwnView['badges']) =>
  [...BADGES].sort((a, b) => Number(b.id in got) - Number(a.id in got));

/**
 * Draws the blur behind the sheet once, too faint to see, while the page is
 * quiet. The browser builds a shader for it the first time, and that stopped the
 * medals in the middle of coming in. It has to cover the screen: a small one
 * does not build it.
 */
export function warmBlur(after: number) {
  let veil: HTMLElement | undefined;
  const id = window.setTimeout(() => {
    veil = document.createElement('i');
    veil.className = s.veil;
    document.body.append(veil);
    window.setTimeout(() => veil?.remove(), 300);
  }, after);
  return () => {
    window.clearTimeout(id);
    veil?.remove();
  };
}

/** Five medals on a card. Tap one and the whole collection opens on it. */
export function BadgeStrip({
  me,
  onWorn,
}: {
  me: OwnView | null;
  onWorn?: (id: BadgeId | null) => void;
}) {
  const got = useMemo(() => me?.badges ?? {}, [me]);
  const list = useMemo(() => inOrder(got), [got]);
  const [open, setOpen] = useState<BadgeId | null>(null);
  const [seen, setSeen] = useState<BadgeId>(list[0].id);
  useEffect(() => warmBlur(900), []);
  const show = (id: BadgeId) => {
    setSeen(id);
    setOpen(id);
  };
  return (
    <>
      <section className={s.strip} aria-labelledby='conquistas'>
        <div className={s.title}>
          <h2 id='conquistas'>Conquistas</h2>
          <span>
            {Object.keys(got).length} de {BADGES.length}
          </span>
        </div>
        <ul>
          {list.slice(0, 5).map(b => (
            <li key={b.id}>
              <button
                type='button'
                onClick={() => show(b.id)}
                aria-label={`${b.name}${b.id in got ? ', sua' : ', ainda não ganhou'}`}
              >
                <Badge id={b.id} size='100%' locked={!(b.id in got)} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      <Sheet
        open={open !== null}
        onClose={() => setOpen(null)}
        label='Conquistas'
        tall
      >
        <BadgeRoom
          key={seen}
          me={me}
          list={list}
          start={seen}
          onWorn={onWorn}
        />
      </Sheet>
    </>
  );
}
