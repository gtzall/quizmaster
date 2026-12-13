/** An answer bubble. When `on`, black pen strokes fill it. */
export function Bubble({ letter, on = false, size, className = '' }: { letter?: string; on?: boolean; size?: string; className?: string }) {
  return (
    <span className={`bubble ${className}`} data-on={on} style={size ? ({ '--b': size } as React.CSSProperties) : undefined} aria-hidden='true'>
      <svg className='scribble' viewBox='0 0 40 40'>
        <path pathLength={1} d='M9 11 19 5 8 19 28 6 6 27 34 10 9 33 36 17 15 36 35 25 25 36 32 31' />
      </svg>
      {letter && <span className='letter'>{letter}</span>}
    </span>
  );
}
