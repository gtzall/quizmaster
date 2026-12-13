'use client';

import { Bubble } from '@/components/quiz/Bubble';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/** A radio group drawn as the bubbles of an answer card. `min` is the column width. */
export function Chips<T extends string>({ name, legend, options, value, onChange, min = 220 }: { name: string; legend: string; options: ChipOption<T>[]; value: T; onChange: (v: T) => void; min?: number }) {
  return (
    <fieldset style={{ border: 0, borderTop: '2px solid var(--ink)', padding: '14px 0 0', margin: '0 0 30px', minWidth: 0 }}>
      <legend style={{ float: 'left', width: '100%', font: '700 25px/1.1 var(--font-display)', letterSpacing: '-0.02em', marginBottom: 8, padding: 0 }}>{legend}</legend>
      <div className='chips' style={{ clear: 'both', '--chip': `${min}px` } as React.CSSProperties}>
        {options.map(o => (
          <label key={o.value} className='chip'>
            <input type='radio' name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <Bubble on={value === o.value} />
            <span className='chip-text'>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
