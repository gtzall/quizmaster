/** Hand-drawn loop in blue pen, drawn once when mounted. Fills its parent. */
export function PenCircle({ color = 'var(--pen)' }: { color?: string }) {
  return (
    <svg className='pen-mark' viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden='true'>
      <path
        d='M7 23C3 10 38 3 68 4c23 1 31 9 28 19-3 10-34 14-60 13C14 35 2 29 5 20c2-7 15-12 27-13'
        stroke={color}
        pathLength={1}
      />
    </svg>
  );
}

/** Quick red-pen strike over a wrong answer. */
export function PenStrike() {
  return (
    <svg className='pen-mark pen-strike' viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden='true'>
      <path d='M3 24C25 19 55 25 97 15' stroke='var(--red)' pathLength={1} />
    </svg>
  );
}
