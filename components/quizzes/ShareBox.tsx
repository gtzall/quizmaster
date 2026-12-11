'use client';

import { useState } from 'react';

export function ShareBox({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className='field' style={{ maxWidth: 620 }}>
      <label htmlFor='share'>Link do quiz</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <input id='share' className='input' readOnly value={url} onFocus={e => e.currentTarget.select()} />
        <button
          type='button'
          className='btn btn-small'
          onClick={() =>
            navigator.clipboard
              .writeText(url)
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }
        >
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
    </div>
  );
}
