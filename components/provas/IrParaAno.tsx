'use client';

import { useEffect, useRef, useState } from 'react';
import s from './catalogo.module.css';

/** A line with every year of a long list. It stays on top and shows the year that is on the screen. */
export function IrParaAno({ anos, prefixo, nome }: { anos: number[]; prefixo: string; nome: string }) {
  const [aqui, setAqui] = useState<number | null>(null);
  const fita = useRef<HTMLElement>(null);
  useEffect(() => {
    let quadro = 0;
    const ver = () => {
      quadro = 0;
      const linha = fita.current!.getBoundingClientRect().bottom + 40;
      const pedido = location.hash.startsWith(`#${prefixo}-`) ? Number(location.hash.slice(prefixo.length + 2)) : null;
      let atual: number | null = null;
      let topo = -Infinity;
      for (const a of anos) {
        const t = document.getElementById(`${prefixo}-${a}`)!.getBoundingClientRect().top;
        // Years side by side: the one asked for, or the first of the row.
        if (t <= linha && (t > topo + 1 || (a === pedido && t > topo - 1))) [atual, topo] = [a, t];
        // The foot of the page: the last years have no more room to reach the line.
        else if (a === pedido && atual && Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) [atual, topo] = [a, Infinity];
      }
      setAqui(atual);
    };
    const rolou = () => (quadro ||= requestAnimationFrame(ver));
    addEventListener('scroll', rolou, { passive: true });
    rolou();
    return () => {
      removeEventListener('scroll', rolou);
      cancelAnimationFrame(quadro);
    };
  }, [anos, prefixo]);
  useEffect(() => {
    const el = fita.current!.querySelector<HTMLElement>('[aria-current]');
    if (el) fita.current!.scrollTo({ left: el.offsetLeft - (fita.current!.clientWidth - el.offsetWidth) / 2 });
  }, [aqui]);
  return (
    <nav ref={fita} className={s.irpara} aria-label={nome}>
      {anos.map(a => (
        <a key={a} href={`#${prefixo}-${a}`} aria-current={a === aqui ? 'true' : undefined}>
          {a}
        </a>
      ))}
    </nav>
  );
}
