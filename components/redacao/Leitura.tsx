'use client';

import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Character } from '@/components/cast';
import { calm } from '@/lib/client/motion';
import type { Lente } from '@/lib/redacao/criterios';
import { linhasDe } from '@/lib/redacao/linhas';
import { destacar } from '@/lib/redacao/regras';
import type { Redacao } from '@/lib/redacao/tipos';
import s from './leitura.module.css';
import { Pagina } from './Pagina';

/** Where the small sheet was when it was handed in. The reader's sheet leaves from there. */
let voo: { id: string; de: DOMRect } | null = null;
export function guardarPagina(id: string) {
  const c = document.querySelector('[data-pagina]')?.getBoundingClientRect();
  voo = c?.width ? { id, de: c } : null;
}
const LENDO = 1500;

/**
 * The essay as whoever corrects it receives it. Handed in, the small sheet flies into the pigeon's wings, it reads
 * line by line, and the pen strokes become the text to read again. Any touch ends it.
 */
export const Leitura = memo(function Leitura({ redacao: r, lente, tema }: { redacao: Redacao; lente?: Lente | null; tema: string }) {
  const folha = useRef<HTMLDivElement>(null);
  const [lendo, setLendo] = useState(() => voo?.id === r.id && !calm());
  const [olho, setOlho] = useState({ x: 0, y: 0.7 });
  const linhas = useMemo(() => linhasDe(r.modo === 'papel' ? '' : r.texto, r.letra), [r.letra, r.modo, r.texto]);
  const partes = useMemo(() => (lente ? destacar(r.texto, lente, tema) : r.texto.split('\n').filter(p => p.trim()).map(t => [{ t, on: false }])), [lente, r.texto, tema]);

  useLayoutEffect(() => {
    if (!lendo || !voo) return;
    const { de } = voo;
    const e = folha.current!;
    const para = e.getBoundingClientRect();
    const k = de.width / para.width;
    const dx = de.left - para.left;
    const dy = Math.max(-200, Math.min(innerHeight, de.top)) - para.top;
    const vai = e.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${k})`, easing: 'cubic-bezier(.5,0,.75,.6)' },
        // Lifted off the table before it goes.
        { transform: `translate(${dx * 0.96}px, ${dy * 0.96 - 26}px) scale(${k * 1.09}) rotate(-5deg)`, offset: 0.24, easing: 'cubic-bezier(.45,0,.2,1)' },
        { transform: 'translate(0, 7px) scale(1.012) rotate(.7deg)', offset: 0.82, easing: 'ease-out' },
        { transform: 'none' },
      ],
      { duration: 820, fill: 'backwards' }
    );
    let quadro = 0;
    let t = 0;
    const fim = () => setLendo(false);
    vai.onfinish = () => {
      const desde = performance.now();
      let antes = -1;
      quadro = requestAnimationFrame(function passo(agora) {
        const p = Math.min(1, (agora - desde) / LENDO);
        // The eyes jump from line to line as eyes do, not in a smooth slide.
        const i = Math.floor(p * 12);
        if (i !== antes) setOlho({ x: i % 2 ? 0.75 : -0.75, y: 0.45 + p * 0.55 });
        antes = i;
        e.style.setProperty('--lido', String(p));
        if (p < 1) quadro = requestAnimationFrame(passo);
        else t = window.setTimeout(fim, 120);
      });
    };
    const jeitos = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    for (const j of jeitos) window.addEventListener(j, fim, { passive: true });
    return () => {
      vai.cancel();
      cancelAnimationFrame(quadro);
      window.clearTimeout(t);
      for (const j of jeitos) window.removeEventListener(j, fim);
      voo = null;
    };
  }, [lendo]);

  return (
    <div className={s.leitor} data-lendo={lendo}>
      <div className={s.quem}>
        <Character id='pombo' size='100%' state={lendo ? 'waiting' : 'idle'} look={lendo ? olho : undefined} follow={!lendo} />
      </div>
      <div ref={folha} className={s.folha}>
        {lendo && (
          <div className={s.risco}>
            <Pagina linhas={linhas} cabe={r.letra} contadas={r.modo === 'papel' ? (r.linhasNoPapel ?? 0) : 0} />
          </div>
        )}
        <div className={s.texto} tabIndex={0} role='region' aria-label='Sua redação'>
          {r.modo === 'papel' ? (
            <p className={s.papel}>
              Sua redação está no papel{r.linhasNoPapel ? `, com ${r.linhasNoPapel} linhas` : ''}. Deixe a folha ao lado e leia como se fosse de outra pessoa.
            </p>
          ) : partes.length ? (
            partes.map((p, i) => <p key={i}>{p.map((x, j) => (x.on ? <mark key={j}>{x.t}</mark> : x.t))}</p>)
          ) : (
            <p className={s.papel}>A folha está em branco.</p>
          )}
        </div>
      </div>
    </div>
  );
});
