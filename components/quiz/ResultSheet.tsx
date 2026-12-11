import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatClock, percent } from '@/lib/game/scoring';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import { PenCircle } from './PenMarks';
import s from './result.module.css';

interface Props {
  title: string;
  correct: number;
  total: number;
  durationMs?: number;
  byArea?: Partial<Record<Area, { correct: number; total: number }>>;
  saved: 'account' | 'local' | null;
  children?: ReactNode;
  actions: ReactNode;
}

export function ResultSheet({ title, correct, total, durationMs, byArea, saved, children, actions }: Props) {
  const areas = Object.entries(byArea ?? {}) as [Area, { correct: number; total: number }][];
  return (
    <section className='sheet' aria-labelledby='result-title'>
      <div className={s.top}>
        <div>
          <h2 id='result-title' className={s.title}>{title}</h2>
          <p className={s.meta}>
            {correct} de {total} certas ({percent(correct, total)}%)
            {durationMs !== undefined && <> em {formatClock(durationMs / 1000)}</>}.
          </p>
        </div>
        <p className={s.grade} aria-hidden='true'>
          {correct}
          <small>/{total}</small>
          <PenCircle color='var(--red)' />
        </p>
      </div>

      {areas.length > 0 && (
        <ul className={s.areas} aria-label='Resultado por área'>
          {areas.map(([area, v]) => (
            <li key={area} className={s.area}>
              <span>{AREA_LABEL[area]}</span>
              <span className={s.bar} aria-hidden='true'>
                <span className={s.fill} style={{ width: `${percent(v.correct, v.total)}%` }} />
              </span>
              <strong>
                {v.correct}/{v.total}
              </strong>
            </li>
          ))}
        </ul>
      )}

      {children}

      {saved === 'account' && <p className={s.meta}>Resultado salvo no seu histórico.</p>}
      {saved === 'local' && (
        <p className={s.meta}>
          Resultado salvo neste navegador. <Link href='/cadastro'>Crie uma conta</Link> para guardar o histórico em qualquer lugar.
        </p>
      )}
      <div className={s.actions}>{actions}</div>
    </section>
  );
}
