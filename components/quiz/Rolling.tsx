const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Number whose digits roll to their new value. Decorative: pair it with real text. */
export function Rolling({ value }: { value: number }) {
  const digits = String(value).split('').map(Number);
  return (
    <span className='roll' aria-hidden='true'>
      {digits.map((d, i) => (
        // Keyed from the right, so the units stay the units when a ten appears.
        <span key={digits.length - i} className='roll-digit'>
          <span style={{ transform: `translateY(${-d}em)` }}>
            {DIGITS.map(n => (
              <i key={n}>{n}</i>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
