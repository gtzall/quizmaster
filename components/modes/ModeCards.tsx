'use client';

import Link from 'next/link';
import { useState } from 'react';
import { HalftoneShape, type ShapeKind } from './HalftoneShape';
import s from './modes.module.css';

const MODES: { href: string; title: string; text: string; detail: string; shape: ShapeKind; span: 'wide' | 'narrow' }[] = [
  {
    href: '/prova',
    title: 'Prova ENEM',
    text: 'Escolha o ano e a área. O relógio corre no ritmo do exame e a nota sai por área.',
    detail: 'De 10 a 90 questões',
    shape: 'box',
    span: 'wide',
  },
  {
    href: '/duelo',
    title: 'Duelo contra o robô',
    text: 'Dez rodadas, a mesma questão para os dois. Três robôs, do Rabisco ao Nanquim.',
    detail: 'Regras abertas antes de começar',
    shape: 'octa',
    span: 'narrow',
  },
  {
    href: '/treino',
    title: 'Treino rápido',
    text: 'Dez questões e a correção na hora, com a explicação quando a fonte tiver.',
    detail: 'Uns 15 minutos',
    shape: 'torus',
    span: 'narrow',
  },
  {
    href: '/estudo',
    title: 'Modo estudo',
    text: 'Sem relógio. Abra uma prova, tente, veja o gabarito e a fonte de cada questão.',
    detail: 'Volte e avance à vontade',
    shape: 'sphere',
    span: 'wide',
  },
];

function Card({ mode }: { mode: (typeof MODES)[number] }) {
  const [active, setActive] = useState(false);
  return (
    <Link
      href={mode.href}
      className={`${s.card} ${mode.span === 'wide' ? s.wide : s.narrow}`}
      data-halftone-host
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <span className={s.shape}>
        <HalftoneShape kind={mode.shape} active={active} />
      </span>
      <span className={s.body}>
        <span className={s.title}>{mode.title}</span>
        <span className={s.text}>{mode.text}</span>
        <span className={s.detail}>{mode.detail}</span>
      </span>
    </Link>
  );
}

export function ModeCards() {
  return (
    <div className={s.grid}>
      {MODES.map(m => (
        <Card key={m.href} mode={m} />
      ))}
    </div>
  );
}
