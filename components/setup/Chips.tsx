'use client';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/** A radio group drawn as chips. */
export function Chips<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: ChipOption<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className='field' style={{ border: 0, padding: 0, margin: '0 0 22px' }}>
      <legend style={{ marginBottom: 8 }}>{legend}</legend>
      <div className='chips'>
        {options.map(o => (
          <label key={o.value} className='chip'>
            <input type='radio' name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
