'use client';

import { useState } from 'react';
import { messageOf } from '@/lib/client/api';
import { useFavoritos } from '@/lib/client/favoritos';
import s from './favoritar.module.css';

/** A ribbon marker. Marked, it drops down in the colour of whatever it is on. */
export function Favoritar({ k, nome, jeito = 'fita' }: { k: string; nome: string; jeito?: 'fita' | 'linha' | 'botao' }) {
  const { lista, pronto, alternar } = useFavoritos();
  const [erro, setErro] = useState<string | null>(null);
  const tem = !!lista?.some(f => f.k === k);
  const dizer = `Favoritar ${nome}`;
  return (
    <span className={s.caixa} data-jeito={jeito}>
      <button
        type='button'
        className={jeito === 'botao' ? `btn soft small ${s.botao}` : s.toque}
        aria-pressed={tem}
        aria-label={dizer}
        disabled={!lista || !pronto}
        onClick={() => {
          setErro(null);
          alternar(k).catch((e: unknown) => setErro(messageOf(e)));
        }}
      >
        <span className={s.fita} aria-hidden='true' />
        {jeito === 'botao' && (tem ? 'Nos favoritos' : 'Favoritar')}
      </button>
      {erro && (
        <span className={s.erro} role='alert'>
          {erro}
        </span>
      )}
    </span>
  );
}
