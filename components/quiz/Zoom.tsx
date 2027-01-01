'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/Icon';
import s from './question.module.css';

/** An exam image. Maps and charts have small print, so a tap opens it as large as the screen. */
export function Zoom({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  const [lost, setLost] = useState(false);
  const [tries, setTries] = useState(0);
  const again = () => {
    setLost(false);
    setTries(tries + 1);
  };
  return (
    <span className={s.figure}>
      <button type='button' className={s.zoom} aria-label={lost ? 'A imagem não abriu. Tentar de novo' : `Ampliar: ${alt}`} onClick={lost ? again : () => setOpen(true)}>
        {lost ? (
          'A imagem não abriu. Toque para tentar de novo.'
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- remote exam images of unknown size
          <img key={tries} src={src} alt={alt} loading='lazy' onError={() => setLost(true)} />
        )}
      </button>
      {open &&
        createPortal(
          <dialog ref={el => void (el && !el.open && el.showModal())} className={s.large} aria-label={alt} onClose={() => setOpen(false)} onClick={() => setOpen(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- same image, full size */}
            <img src={src} alt='' />
            <button type='button' aria-label='Fechar'>
              <Icon name='fechar' />
            </button>
          </dialog>,
          document.body
        )}
    </span>
  );
}
