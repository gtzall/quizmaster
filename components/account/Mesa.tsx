'use client';

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Character, type BadgeId, type CastId, type CharacterId } from '@/components/cast';
import { colourOf } from '@/components/cast/data';
import { AREA_LABEL, type Area } from '@/lib/questions/types';
import s from './mesa.module.css';

/** Each area is somebody of the class, as in the practice. */
const DE_QUEM: Record<Area, CharacterId> = { linguagens: 'estilosa', 'ciencias-humanas': 'gotica', 'ciencias-natureza': 'pombo', matematica: 'nerd', geral: 'descolado' };
const CURTO: Record<Area, string> = { linguagens: 'Linguagens', 'ciencias-humanas': 'Humanas', 'ciencias-natureza': 'Natureza', matematica: 'Matemática', geral: 'Gerais' };

export type PorArea = [Area, { correct: number; total: number }][];

/**
 * Your desk. The pile is what you have already studied: a book per area, as thick as the questions done, the weakest on
 * top because it is the next to open. Each one opens the practice of its area. The calendar counts the days in a row.
 */
export function Mesa({ look, worn, areas, dias, children }: { look: CastId; worn?: BadgeId | null; areas: PorArea; dias: number | null; children: ReactNode }) {
  const mais = Math.max(1, ...areas.map(([, v]) => v.total));
  return (
    <section className={s.mesa} aria-label='Sua mesa'>
      <div className={s.cima}>
        <div className={s.voce}>
          <Character id={look} size='100%' follow worn={worn} />
        </div>
        <div className={s.coisas}>
          <p className={s.calendario}>
            <b>{dias ?? '\u00a0'}</b>
            {dias === 1 ? 'dia seguido' : 'dias seguidos'}
          </p>
          <ul className={s.pilha} aria-label='Por área, da que mais precisa para a que menos precisa'>
            {areas.length === 0 ? (
              <li>
                <Link href='/treino?ja=1' style={{ '--cor': colourOf(look), '--g': 0.5 } as CSSProperties}>
                  Faça dez questões
                </Link>
              </li>
            ) : (
              areas.map(([a, v]) => (
                <li key={a}>
                  <Link
                    href={a === 'geral' ? '/treino' : `/treino/nivel?area=${a}`}
                    style={{ '--cor': colourOf(DE_QUEM[a]), '--g': v.total / mais, '--v': v.correct / v.total } as CSSProperties}
                    aria-label={`Treinar ${AREA_LABEL[a]}: ${v.correct} certas de ${v.total}`}
                  >
                    {CURTO[a]}
                    <span>
                      <b>{v.correct}</b> de {v.total}
                    </span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
      <div className={s.tampo} aria-hidden='true' />
      <div className={s.frente}>{children}</div>
    </section>
  );
}
