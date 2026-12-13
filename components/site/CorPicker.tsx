'use client';

import { trocarCor, useCor } from '@/lib/client/cor';
import { COR_LABEL, CORES } from '@/lib/cor';

/** Pick the colour of the booklet, like the four covers of a real exam. */
export function CorPicker() {
  const atual = useCor();
  return (
    <fieldset className='cores'>
      <legend className='sr-only'>Cor do caderno</legend>
      {CORES.map(c => (
        <label key={c} title={COR_LABEL[c]}>
          <input type='radio' name='cor' value={c} checked={atual === c} onChange={() => trocarCor(c)} aria-label={COR_LABEL[c]} />
          <span data-cor={c} />
        </label>
      ))}
    </fieldset>
  );
}
