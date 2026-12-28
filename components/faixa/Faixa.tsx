import type { CSSProperties } from 'react';
import type { CharacterId } from '@/components/cast';
import s from './faixa.module.css';

/** A tape with one word running along it. Decoration: whatever it says is also written somewhere as text. */
export function Faixa({
  children,
  className = '',
  vezes = 6,
  volta = false,
}: {
  children: string;
  className?: string;
  vezes?: number;
  /** Runs the other way. */ volta?: boolean;
}) {
  return (
    <div
      className={`${s.faixa} ${className}`}
      data-volta={volta || undefined}
      aria-hidden='true'
    >
      <div>
        {Array.from({ length: vezes * 2 }, (_, i) => (
          <span key={i}>{children}</span>
        ))}
      </div>
    </div>
  );
}

type ComPata = Exclude<CharacterId, 'pombo' | 'tilt'>;
/** The pigeon has wings and Tilt lost his arms, so neither holds anything. */
export const temPata = (id: CharacterId): id is ComPata =>
  id !== 'pombo' && id !== 'tilt';

/** The hands of someone who is behind an edge, closed over it. Stands in a box whose bottom line is the edge. */
export function Patas({
  id,
  className = '',
  style,
}: {
  id: CharacterId;
  className?: string;
  style?: CSSProperties;
}) {
  if (!temPata(id)) return null;
  return (
    <span
      className={`${s.patas} ${className}`}
      style={style}
      aria-hidden='true'
    >
      {/* eslint-disable @next/next/no-img-element -- pictures of our own */}
      <img
        src={`/turma/p2/${id}-pata.webp`}
        alt=''
        width={300}
        height={214}
        loading='lazy'
        decoding='async'
      />
      <img
        src={`/turma/p2/${id}-pata.webp`}
        alt=''
        width={300}
        height={214}
        loading='lazy'
        decoding='async'
      />
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}
