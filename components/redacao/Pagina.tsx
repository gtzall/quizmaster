import { memo } from 'react';
import { MAX_LINHAS, POUCAS_LINHAS } from '@/lib/redacao/linhas';
import s from './pagina.module.css';

/** The sheet, in units of its own: 210 wide, one line every 8.6. */
const X = 21;
const LARGO = 179;
const TOPO = 21;
const PASSO = 8.6;
const y = (i: number) => TOPO + (i + 1) * PASSO;
const REGUA = Array.from({ length: MAX_LINHAS }, (_, i) => `M${X - 3} ${y(i).toFixed(1)}h${LARGO + 6}`).join('');

const SOBE = /[bdfhklt0-9A-ZÀ-Þ!?]/;
const DESCE = /[gjpqyç,;]/;
/** One line of text as a pen would leave it: tall letters go up, tails go down. It can be recognised, not read. */
function traco(linha: string, i: number, passo: number) {
  let d = '';
  let x = X;
  let solta = true;
  for (const c of linha) {
    if (c === ' ') solta = true;
    else {
      if (solta) d += `M${x.toFixed(1)} ${(y(i) - 1.7).toFixed(1)}`;
      solta = false;
      const h = SOBE.test(c) ? -9.4 : DESCE.test(c) ? 5.4 : -4.4;
      d += `q${(passo * 0.45).toFixed(2)} ${h} ${passo.toFixed(2)} 0`;
    }
    x += passo;
  }
  return d;
}
/** Only the line that changed is drawn again. */
const Tinta = memo(function Tinta({ linha, i, passo }: { linha: string; i: number; passo: number }) {
  return <path className={s.tinta} data-passou={i >= MAX_LINHAS} d={traco(linha, i, passo)} />;
});

/** The official sheet in small, with the text falling on its 30 lines. `contadas` is for paper: how many lines, without what they say. */
export const Pagina = memo(function Pagina({ linhas, cabe, contadas = 0 }: { linhas: readonly string[]; cabe: number; contadas?: number }) {
  const n = Math.max(linhas.length, contadas);
  // What does not fit hangs under the sheet, up to a point.
  const sobra = Math.min(6, Math.max(0, n - MAX_LINHAS));
  return (
    <svg className={s.pagina} viewBox={`0 0 210 ${294 + sobra * PASSO}`} aria-hidden='true'>
      <rect className={s.papel} width='210' height='294' rx='7' />
      <path className={s.minimo} d={`M${X - 3} ${y(POUCAS_LINHAS - 1).toFixed(1)}h${LARGO + 6}`} />
      <path className={s.regua} d={REGUA} />
      <g className={s.numeros}>
        {Array.from({ length: MAX_LINHAS }, (_, i) => (
          <text key={i} x={12} y={y(i) - 1.6} data-cheia={i < n}>
            {i + 1}
          </text>
        ))}
      </g>
      {linhas.slice(0, MAX_LINHAS + 6).map((l, i) => (
        <Tinta key={i} linha={l} i={i} passo={LARGO / cabe} />
      ))}
      {contadas > 0 && <path className={s.contada} d={Array.from({ length: Math.min(contadas, MAX_LINHAS + 6) }, (_, i) => `M${X} ${(y(i) - 2.8).toFixed(1)}h${LARGO}`).join('')} />}
    </svg>
  );
});
