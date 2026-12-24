'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CharacterId } from '@/components/cast';
import { Reading } from '@/components/quiz/QuestionView';
import { api, messageOf } from '@/lib/client/api';
import { paint } from '@/lib/client/cast';
import type { QuestaoFavorita } from '@/lib/favoritos';
import type { Question } from '@/lib/questions/types';
import s from './aberta.module.css';

/** The whole question to read, before deciding to answer it. The key is not here. */
export function QuestaoAberta({ q, quem, onResponder }: { q: QuestaoFavorita; quem: CharacterId; onResponder: () => void }) {
  const [toda, setToda] = useState<Question | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const buscar = useCallback(() => {
    setErro(null);
    api<{ questao: Question }>(`/api/favoritos/questao?id=${q.id}`).then(
      r => setToda(r.questao),
      (e: unknown) => setErro(messageOf(e))
    );
  }, [q.id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- asks the server for the question
  useEffect(buscar, [buscar]);

  return (
    <div className={s.aberta} style={paint(quem)} aria-busy={!toda && !erro}>
      <div className={s.texto}>
        {toda ? (
          <>
            <Reading question={toda} index={0} />
            <ol className={s.opcoes} aria-label='Alternativas'>
              {toda.alternatives.map(a => (
                <li key={a.letter}>
                  <i aria-hidden='true'>{a.letter}</i>
                  <span>
                    <span className='sr-only'>Alternativa {a.letter}: </span>
                    {a.text}
                    {a.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- remote exam image of unknown size
                      <img src={a.image} alt={`Imagem da alternativa ${a.letter}`} loading='lazy' />
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <p className={s.sobre}>{q.sobre}</p>
            <p className={s.resumo}>{q.texto}</p>
            {erro && (
              <p className='note' role='alert'>
                {erro}{' '}
                <button className='link' onClick={buscar}>
                  Tentar de novo
                </button>
              </p>
            )}
          </>
        )}
      </div>
      <div className={s.pe}>
        <button className='btn wide' onClick={onResponder}>
          Responder agora
        </button>
      </div>
    </div>
  );
}
