import Link from 'next/link';
import { Character } from '@/components/cast';
import s from './shell.module.css';

export function Logo() {
  return (
    <Link href='/' className={s.logo} aria-label='QuizMaster, página inicial'>
      <Character id='caramelo' size={54} />
      <span>QuizMaster</span>
    </Link>
  );
}
