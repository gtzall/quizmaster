'use client';

import { trocarCor, useCor } from '@/lib/client/cor';
import { COR_LABEL, CORES } from '@/lib/cor';
import s from './home.module.css';

/** The name of the colour, as big as on a real cover. Press it to get the next booklet. */
export function GiantCor() {
  const atual = useCor();
  const proxima = CORES[(CORES.indexOf(atual) + 1) % CORES.length];
  return (
    <button type='button' className={s.giant} aria-label={`Caderno ${COR_LABEL[atual].toLowerCase()}. Trocar de cor`} onClick={() => trocarCor(proxima)}>
      {CORES.map(c => (
        <span key={c} data-so={c}>
          {COR_LABEL[c]}
        </span>
      ))}
    </button>
  );
}
