import Link from 'next/link';

/** Wordmark: the Q gets circled in blue pen, like a marked answer. */
export function Logo() {
  return (
    <Link href='/' className='logo' aria-label='QuizMaster, página inicial'>
      <span className='logo-q' aria-hidden='true'>
        Q
        <svg viewBox='0 0 48 44' fill='none'>
          <path
            d='M8 24C4 11 22 3 35 8c11 4 12 20 3 27-9 7-27 6-31-5-2-7 3-15 11-18'
            stroke='var(--pen)'
            strokeWidth='2.2'
            strokeLinecap='round'
          />
        </svg>
      </span>
      <span>uizMaster</span>
    </Link>
  );
}
