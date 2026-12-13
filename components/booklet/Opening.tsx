'use client';

import { useEffect, useRef, useState } from 'react';
import { getCor, setCor, sortearCor } from '@/lib/client/cor';
import { CORES, type Cor } from '@/lib/cor';
import { CoverFace, type CoverInfo } from './Cover';
import s from './booklet.module.css';

const BEAT = 170;
const MIN_BEATS = 5;
/** Same length as the keyframes "open" in booklet.module.css. */
const OPEN_MS = 820;

interface Props {
  info: CoverInfo;
  /** Where the cover lies on the page, so it moves instead of popping up. */
  from: DOMRect | null;
  ready: boolean;
  onDone: () => void;
}

/**
 * The loading state of a session: the pile of booklets is shuffled, one colour
 * is dealt and its cover opens over the first question. Only mounted when
 * motion is welcome. A click or key opens it as soon as the questions are in.
 */
export function Opening({ info, from, ready, onDone }: Props) {
  const [deal] = useState<{ first: Cor; target: Cor }>(() => ({ first: getCor(), target: sortearCor() }));
  const pile = [deal.first, ...CORES.filter(c => c !== deal.first)];
  const [beat, setBeat] = useState(0);
  const [hurry, setHurry] = useState(false);
  const [open, setOpen] = useState(false);
  const pileRef = useRef<HTMLDivElement>(null);
  const top = pile[beat % pile.length];

  useEffect(() => {
    const el = pileRef.current;
    if (!el || !from) return;
    const to = el.getBoundingClientRect();
    el.animate(
      [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: 'none' }],
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }, [from]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(onDone, OPEN_MS);
      return () => window.clearTimeout(id);
    }
    const enough = hurry || beat >= MIN_BEATS;
    const id = window.setTimeout(() => {
      if (ready && enough && top === deal.target) {
        setCor(deal.target);
        setOpen(true);
      } else setBeat(b => b + 1);
    }, BEAT);
    return () => window.clearTimeout(id);
  }, [beat, deal.target, hurry, onDone, open, ready, top]);

  useEffect(() => {
    const skip = () => (open ? onDone() : setHurry(true));
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [onDone, open]);

  return (
    <div className={s.opening} data-open={open} onClick={() => (open ? onDone() : setHurry(true))}>
      <div className={s.pile} ref={pileRef}>
        {pile.map((cor, i) => {
          const depth = (i - (beat % pile.length) + pile.length) % pile.length;
          return (
            <div key={cor} className={s.card} data-depth={depth} data-open={open && depth === 0}>
              <CoverFace info={info} cor={cor} />
            </div>
          );
        })}
      </div>
      <p className={s.wait} role='status'>
        {open ? '' : beat > 18 ? 'O enem.dev está demorando. Ainda buscando.' : 'Sorteando a cor do seu caderno'}
      </p>
    </div>
  );
}
