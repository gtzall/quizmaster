'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Character, type CharacterId, type CharacterState } from '@/components/cast';
import { paint } from '@/lib/client/cast';
import { calm } from '@/lib/client/motion';
import { melhorGrade } from '@/lib/favoritos';
import { ritmo } from '@/lib/game/ritmo';
import s from './cartao.module.css';
import r from './result.module.css';
import { Rolling } from './Rolling';

export type Como = 'certa' | 'errada' | 'branco' | 'anulada';
export interface Bolha {
  n: number;
  /** The letter marked, or null. */
  marca: string | null;
  /** Only after the correction. */
  como?: Como;
  certa?: string;
  /** Counts in the score. An annulled question may count for everyone. */
  vale?: boolean;
}

/**
 * Where each bubble was on the last screen that had it. The sheet being
 * filled, the one waiting for the correction and the corrected one are three
 * screens, and the same bubbles go from one to the next, in VOO ms.
 */
export const VOO = 640;
let voo: { id: string; desde: number; de: Map<number, DOMRect> } | null = null;

/** Called right before the screen changes: every element with data-bolha is remembered. */
export function guardarBolhas(id: string) {
  const de = new Map<number, DOMRect>();
  for (const e of document.querySelectorAll<HTMLElement>('[data-bolha]')) {
    // A line the browser left undrawn, far from the screen, answers for its bubble: asking the bubble would lay the whole sheet out again.
    const linha = e.checkVisibility?.({ contentVisibilityAuto: true }) === false && e.closest('[data-questao]')?.getBoundingClientRect();
    const c = linha ? new DOMRect(linha.x + linha.width / 2 - 18, linha.y, 36, 36) : e.getBoundingClientRect();
    if (c.width) de.set(Number(e.dataset.bolha), c);
  }
  voo = { id, desde: voo?.id === id ? voo.desde : performance.now(), de };
}

/** The sheet, one bubble per question. With `tempos` it is corrected bubble by bubble. */
export function Cartao({ id, bolhas, tempos, onAbrir }: { id: string; bolhas: Bolha[]; tempos?: number[] | null; onAbrir?: (i: number) => void }) {
  const lista = useRef<HTMLOListElement>(null);
  const n = bolhas.length;

  useLayoutEffect(() => {
    const ol = lista.current!;
    if (voo?.id === id && voo.de.size && !calm()) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const { de } = voo;
      const alto = window.innerHeight;
      // All the reading first and the moving after, so the page is laid out once.
      const agora = [...ol.querySelectorAll<HTMLElement>('[data-bolha]')].map(b => [b, b.getBoundingClientRect()] as const);
      for (const [i, [b, c]] of agora.entries()) {
        const a = de.get(Number(b.dataset.bolha));
        if (!a) continue;
        const dx = a.left + a.width / 2 - c.left - c.width / 2;
        // Lines far down the sheet come in from the edge, not from a thousand pixels away.
        const dy = Math.max(-50, Math.min(alto + 50, a.top + a.height / 2)) - c.top - c.height / 2;
        if (Math.abs(dx) + Math.abs(dy) < 1) continue;
        const e = a.height / c.height;
        const perto = Math.abs(dx) + Math.abs(dy) < 60;
        b.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${e})`, easing: 'cubic-bezier(.5,0,.2,1)' },
            { transform: `translate(${dx * -0.02}px, ${dy * -0.02}px) scale(.94)`, offset: 0.78, easing: 'ease-out' },
            { transform: 'none' },
          ],
          { duration: perto ? 220 : 460, delay: perto ? 0 : Math.min(i * 7, 240), fill: 'backwards' }
        );
      }
    }
    return () => {
      if (voo?.id === id) guardarBolhas(id);
    };
  }, [id]);

  useEffect(() => {
    if (!tempos) return;
    const linhas = lista.current!.children;
    const desde = performance.now();
    let i = 0;
    let quadro = requestAnimationFrame(function passo(agora) {
      while (i < tempos.length && tempos[i] <= agora - desde) linhas[i++].toggleAttribute('data-vai', true);
      if (i < tempos.length) quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [tempos]);

  return (
    <ol
      ref={lista}
      className={s.cartao}
      aria-label='Questões'
      data-corrige={!!tempos}
      data-cheio={n > 20}
      style={{ '--p': n <= 20 ? 5 : melhorGrade(n, [10, 9, 8]), '--g': n <= 20 ? Math.min(10, Math.max(5, n)) : melhorGrade(n, [15, 12, 10]) } as CSSProperties}
    >
      {bolhas.map((b, i) => {
        const diz = `Questão ${b.n}, ${b.como === 'certa' ? 'certa' : b.como === 'errada' ? `errada, a certa é a ${b.certa}` : b.como === 'anulada' ? 'anulada' : b.marca ? `marcada ${b.marca}` : 'em branco'}`;
        return (
          <li key={b.n} data-como={b.como} data-vazia={!b.marca}>
            <b data-bolha={b.n} aria-hidden='true'>
              <span>{b.marca}</span>
            </b>
            <em aria-hidden='true'>{(b.como === 'errada' || b.como === 'branco') && b.certa}</em>
            {onAbrir ? <button aria-label={diz} onClick={() => onAbrir(i)} /> : <span className='sr-only'>{diz}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** The bars at the foot of the page stay away until the correction ends. Asked for by whoever stands above the sheet, so it is done before the bubbles are measured and the page is laid out once, not twice. */
function useSemRodape(on: boolean) {
  useLayoutEffect(() => {
    if (!on) return;
    document.documentElement.toggleAttribute('data-corrigindo', true);
    return () => void document.documentElement.toggleAttribute('data-corrigindo', false);
  }, [on]);
}

/**
 * The correction of a sheet that was just handed in. Any touch or key ends it
 * at once. A sheet opened later, or with less motion asked for, is already
 * corrected.
 */
export function useCorrecao(id: string | null, n: number) {
  /** It came from the screen before this one, so whoever handed it in is still here. */
  const [chegou] = useState(() => !!id && voo?.id === id);
  const [tempos] = useState<number[] | null>(() => (id && n && voo?.id === id && !calm() ? ritmo(n, Math.max(120, 620 - (performance.now() - voo.desde))) : null));
  const [fim, setFim] = useState(!tempos);
  useEffect(() => {
    if (fim) {
      if (voo?.id === id) voo = null;
      return;
    }
    const acaba = () => setFim(true);
    const t = window.setTimeout(acaba, tempos!.at(-1)! + 640);
    const jeitos = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    for (const j of jeitos) window.addEventListener(j, acaba, { passive: true });
    return () => {
      window.clearTimeout(t);
      for (const j of jeitos) window.removeEventListener(j, acaba);
    };
  }, [fim, id, tempos]);
  return { tempos: fim ? null : tempos, fim, chegou };
}

/** Whoever goes with you, reading the sheet line by line, and the score that goes up with it. */
export function Corretor({ look, bolhas, tempos, certas, total, state, worn, somar, marcadas }: { look: CharacterId; bolhas: Bolha[]; tempos: number[] | null; certas: number; total: number; state: CharacterState; worn?: Parameters<typeof Character>[0]['worn']; somar?: boolean; marcadas?: boolean }) {
  const [vai, setVai] = useState({ conta: 0, x: 0, y: 0.8 });
  useEffect(() => {
    if (!tempos) return;
    const desde = performance.now();
    let i = 0;
    let conta = 0;
    let quadro = requestAnimationFrame(function passo(agora) {
      const antes = i;
      // The number moves when the bubble lands, not when it is pressed.
      while (i < tempos.length && tempos[i] + 170 <= agora - desde) if (bolhas[i++].vale) conta++;
      if (i !== antes) {
        const colunas = getComputedStyle(document.querySelector(`.${s.cartao}`)!).gridTemplateColumns.split(' ').length;
        setVai({ conta, x: ((i - 1) % colunas) / Math.max(1, colunas - 1) - 0.5, y: 0.5 + (0.5 * i) / tempos.length });
      }
      if (i < tempos.length) quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [bolhas, tempos]);
  const vendo = !!tempos || !!somar;
  useSemRodape(vendo);
  return (
    <div className={r.panel}>
      <div className={r.who}>
        <Character id={look} size='100%' state={vendo ? 'waiting' : state} look={vendo ? { x: vai.x * 2, y: vai.y } : undefined} worn={worn} />
      </div>
      <p className={`${r.score} ${s.placar}`} data-fim={!vendo}>
        <Rolling value={vendo ? vai.conta : certas} />
        <span className='sr-only'>{vendo ? '' : certas}</span>
        <small>{marcadas ? (certas === 1 ? 'marcada' : 'marcadas') : `de ${total}`}</small>
      </p>
    </div>
  );
}

/** Handed in, and the correction on its way: already the page of the result, with the bubbles still black. */
export function Entregando({ id, look, bolhas, titulo, children, preso, acoes }: { id: string; look: CharacterId; bolhas: Bolha[]; titulo: string; children: ReactNode; preso: boolean; acoes?: ReactNode }) {
  return (
    <div className={`wrap ${r.page}`} style={paint(look)}>
      <div className={r.peak}>
        <Corretor look={look} bolhas={bolhas} tempos={null} certas={preso ? bolhas.filter(b => b.marca).length : 0} total={bolhas.length} state='waiting' somar={!preso} marcadas={preso} />
        <section className={r.sheet}>
          <h1 ref={focar} tabIndex={-1}>
            {titulo}
          </h1>
          <p className={`muted ${r.fato}`} role='status'>
            {children}
          </p>
          <Cartao id={id} bolhas={bolhas} />
          {acoes && <div className={`stack ${r.actions}`}>{acoes}</div>}
        </section>
      </div>
    </div>
  );
}

/** The heading takes the focus when the result arrives, so a keyboard or a screen reader starts from it. */
export const focar = (e: HTMLElement | null) => e?.focus({ preventScroll: true });
