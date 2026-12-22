'use client';

import type { CSSProperties } from 'react';
import s from './ui.module.css';

/** Radio group as one control. The white piece slides to the choice. */
export function Segmented<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className={s.seg} style={{ '--n': options.length, '--i': options.findIndex(o => o.value === value) } as CSSProperties}>
      <legend className='sr-only'>{legend}</legend>
      <span className={s.thumb} aria-hidden='true' />
      {options.map(o => (
        <label key={o.value} data-on={value === o.value}>
          <input type='radio' name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

/** Radio group as separate pills, for lists too long for one control. */
export function Choices<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: { value: T; label: string; note?: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className={s.choices}>
      <legend>{legend}</legend>
      <div>
        {options.map(o => (
          <label key={o.value} data-on={value === o.value}>
            <input type='radio' name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
            {o.note && <small>{o.note}</small>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
