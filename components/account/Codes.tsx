'use client';

import { useState } from 'react';
import s from './door.module.css';

const FILE = (codes: string[]) => `QuizMaster, códigos de recuperação\n\n${codes.join('\n')}\n\nCada um serve uma vez, em ${window.location.origin}/recuperar\n`;

/** The recovery codes, on the only occasion they can be read. */
export function Codes({ codes }: { codes: string[] }) {
  const [said, setSaid] = useState('Copiar');
  return (
    <>
      <ul className={s.codes} aria-label='Códigos de recuperação'>
        {codes.map(c => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className={s.keep}>
        <button
          type='button'
          className='btn soft'
          onClick={() =>
            void navigator.clipboard.writeText(codes.join('\n')).then(
              () => setSaid('Copiados'),
              () => setSaid('Não deu')
            )
          }
        >
          {said}
        </button>
        <button
          type='button'
          className='btn soft'
          onClick={() => {
            const url = URL.createObjectURL(new Blob([FILE(codes)], { type: 'text/plain;charset=utf-8' }));
            Object.assign(document.createElement('a'), { href: url, download: 'quizmaster-codigos.txt' }).click();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
          }}
        >
          Baixar
        </button>
      </div>
    </>
  );
}
