'use client';

import { useEffect, useState } from 'react';
import { Lost } from '@/components/site/Lost';
import { AoVoltar } from '@/lib/client/online';
import s from './offline.module.css';

/** Pages worth offering, in the order a person would look for them. The rest of what is kept comes after. */
const FIRST = ['/', '/estudar', '/provas', '/provas/plano', '/favoritos', '/revisao', '/redacao', '/treino'];

/** Stands in the place of a page that was never opened here. The address stays, so the page itself opens when the connection is back. */
export function Offline() {
  const [saved, setSaved] = useState<{ path: string; name: string }[]>([]);
  const again = () => (window.location.pathname === '/offline' ? window.location.replace('/estudar') : window.location.reload());
  useEffect(() => {
    if (!('caches' in window)) return;
    void (async () => {
      const box = await caches.open('qm-paginas-v1');
      const list = await Promise.all(
        (await box.keys()).map(async k => {
          const path = new URL(k.url).pathname;
          const title = /<title>([^<|]*)/.exec((await (await box.match(k))?.text()) ?? '')?.[1].trim() ?? path;
          return { path, name: path === '/' ? 'Página inicial' : title };
        })
      );
      const at = (p: string) => (FIRST.includes(p) ? FIRST.indexOf(p) : FIRST.length);
      setSaved(list.filter(x => x.path !== '/offline').sort((a, b) => at(a.path) - at(b.path)).slice(0, 12));
    })().catch(() => undefined);
  }, []);
  return (
    <>
      <AoVoltar faz={again} caiu />
      <Lost
        who='pombo'
        state='waiting'
        title='O pombo está sem sinal.'
        actions={
          <button className='btn' onClick={again}>
            Tentar agora
          </button>
        }
      >
        Você está sem internet, e esta página ainda não tinha sido aberta neste aparelho. Quando a conexão voltar, ela abre sozinha.
      </Lost>
      {saved.length > 0 && (
        <section className={`wrap ${s.saved}`} aria-labelledby='guardadas'>
          <h2 id='guardadas'>Estas abrem sem internet</h2>
          <ul>
            {saved.map(x => (
              <li key={x.path}>
                {/* A whole load on purpose: without internet only the saved document answers. */}
                <a href={x.path}>{x.name}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
