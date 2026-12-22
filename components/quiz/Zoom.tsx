'use client';

import { useRef } from 'react';
import { Icon } from '@/components/ui/Icon';
import s from './question.module.css';

/** An exam image. Maps and charts have small print, so a tap opens it as large as the screen. */
export function Zoom({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <span className={s.figure}>
      <button type='button' className={s.zoom} aria-label={`Ampliar: ${alt}`} onClick={() => ref.current?.showModal()}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote exam images of unknown size */}
        <img src={src} alt={alt} loading='lazy' />
      </button>
      <dialog ref={ref} className={s.large} aria-label={alt} onClick={() => ref.current?.close()}>
        {/* eslint-disable-next-line @next/next/no-img-element -- same image, full size */}
        <img src={src} alt='' loading='lazy' />
        <button type='button' aria-label='Fechar'>
          <Icon name='fechar' />
        </button>
      </dialog>
    </span>
  );
}
