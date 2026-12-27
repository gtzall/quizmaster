'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wordmark } from '@/components/brand/Wordmark';
import s from './shell.module.css';

/** These pages stand on the colour of whoever you picked, so the name goes in ink. */
const COLOURED = ['/entrar', '/cadastro', '/recuperar'];

export function Logo() {
  const ink = COLOURED.includes(usePathname());
  return (
    <Link href='/' className={s.logo} aria-label='QuizMaster, página inicial'>
      <Wordmark className={`${s.nome} ${ink ? s.tinta : ''}`} />
    </Link>
  );
}
