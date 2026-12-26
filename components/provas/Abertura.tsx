'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import { caminho, tempo, type Ficha } from '@/lib/acervo/folha';
import { CAIXA, trilha, VOLTA } from '@/lib/acervo/voo';
import { paint } from '@/lib/client/cast';
import { abertas } from '@/lib/client/folhas';
import s from './abertura.module.css';
import { lista } from './texto';

/** Bubbles on the wing nearest to us: three rows that close towards the nose. */
const NARIZ = [300, 40];
const ASA = [0.26, 0.5, 0.74].flatMap(u =>
  [0.42, 0.54, 0.66, 0.78, 0.9].map(v => ({
    x: Math.round(NARIZ[0] + v * ((1 - u) * (90 - NARIZ[0]) + u * (10 - NARIZ[0]))),
    y: Math.round(NARIZ[1] + v * ((1 - u) * (66 - NARIZ[1]) + u * (120 - NARIZ[1]))),
    r: Math.round(v * 56) / 10,
    cheia: (Math.round(u * 10) + Math.round(v * 50)) % 3 === 0,
  }))
);

/** An answer sheet folded into a plane, and who flies it. */
function Aviao({ quem }: { quem: CharacterId }) {
  return (
    <>
      <svg viewBox='0 0 300 130'>
        <path d='M300 40L44 2 92 66z' fill='color-mix(in oklab, var(--c), #fff 62%)' />
      </svg>
      <span className={s.piloto}>
        <Character id={quem} size='100%' follow />
      </span>
      <svg viewBox='0 0 300 130'>
        <path d='M300 40L88 80l14 48z' fill='color-mix(in oklab, var(--c), #fff 42%)' />
        <path d='M300 40L10 120l80-54z' fill='#fff' />
        {ASA.map(b => (
          <circle key={`${b.x} ${b.y}`} cx={b.x} cy={b.y} r={b.r} fill={b.cheia ? 'var(--ink)' : 'none'} stroke={b.cheia ? 'var(--ink)' : 'var(--c)'} strokeWidth='1.6' />
        ))}
      </svg>
    </>
  );
}

/**
 * The opening of a board. Its exam is on it as it is: one bubble per question, in the order of the booklet. At ITA they
 * are the runway and the trail of a plane; in the others, a line on the ground. With a sheet left halfway, the bubbles
 * are the ones really marked and whoever flies or walks is at that point.
 */
export function Abertura({ nome, quem, provas, voa, children }: { nome: string; quem: CharacterId; provas: Ficha[]; voa: boolean; children: ReactNode }) {
  const [meio, setMeio] = useState<{ p: Ficha; marcas: string } | null>(null);
  useEffect(() => {
    const f = Object.values(abertas())
      .sort((a, b) => b.aberta - a.aberta)
      .find(f => provas.some(p => p.id === f.prova));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    if (f) setMeio({ p: provas.find(p => p.id === f.prova)!, marcas: f.marcas });
  }, [provas]);

  const p = meio?.p ?? provas[0];
  const marcada = (i: number) => !!meio && !!meio.marcas[i] && meio.marcas[i] !== '.';
  const feitas = meio ? [...meio.marcas].filter(m => m !== '.').length : 0;
  const pontos = useMemo(() => (voa ? trilha(p.questoes) : []), [p.questoes, voa]);
  const blocoDe = (i: number) => Math.max(0, p.blocos.findIndex(b => p.de + i >= b.de && p.de + i <= b.ate));
  const tinta = (i: number) => (marcada(i) ? 'marcada' : blocoDe(i) % 2 ? 'b' : 'a');
  const [x, y] = pontos[meio ? Math.max(0, Math.min(feitas, pontos.length) - 1) : pontos.length - 1] ?? [0, 0];
  const pct = (v: number, de: number) => `${Math.round((v / de) * 1e4) / 100}%`;
  const titulo = `${p.ano}, ${p.nome}`;

  return (
    <section className={s.abertura} data-voa={voa} style={paint(quem)}>
      <div className={s.cena}>
        <h1>{nome}</h1>
        {voa ? (
          <div className={s.ceu} aria-hidden='true'>
            <svg viewBox={`0 0 ${CAIXA.w} ${CAIXA.h}`} preserveAspectRatio='none'>
              {(['a', 'b', 'marcada'] as const).map(t => (
                <path key={t} data-t={t} d={pontos.map(([a, b], i) => (tinta(i) === t ? `M${a} ${b}h.01` : '')).join('')} />
              ))}
            </svg>
            {!meio &&
              p.blocos.length > 1 &&
              p.blocos.map(b => {
                const [bx, by] = pontos[b.de - p.de];
                const longe = Math.hypot(bx - VOLTA.x, by - VOLTA.y) > VOLTA.r;
                return (
                  <span key={b.nome} data-lado={longe ? 'baixo' : bx < VOLTA.x ? 'esquerda' : 'direita'} style={{ left: pct(bx, CAIXA.w), top: pct(by, CAIXA.h) }}>
                    {b.nome}
                  </span>
                );
              })}
            <div className={s.aviao} style={{ '--x': pct(x, CAIXA.w), '--y': pct(y, CAIXA.h) } as CSSProperties}>
              <Aviao quem={quem} />
            </div>
          </div>
        ) : (
          <>
            <span className={s.quem} aria-hidden='true'>
              <Character id={quem} size='100%' follow />
            </span>
            <p className={s.fila} aria-hidden='true'>
              {Array.from({ length: p.questoes }, (_, i) => (
                <i key={i} data-t={tinta(i)} />
              ))}
            </p>
          </>
        )}
      </div>
      <div className={s.texto}>
        <div>
          <p className={s.fato}>
            {meio ? `Você parou com ${feitas} de ${p.questoes} marcadas.` : `${p.questoes} questões${p.minutos && !p.dividido ? ` em ${p.minutos % 60 ? tempo(p.minutos) : `${p.minutos / 60} horas`}` : ''}.`}
          </p>
          <p className={s.partes}>
            {meio ? titulo : `É a prova mais nova daqui: ${titulo}.`}
            {!meio && p.blocos.length > 1 && ` ${lista(p.blocos.map(b => `${b.ate - b.de + 1} de ${b.nome}`))}.`}
          </p>
          <Link className='btn' href={caminho(p.id)}>
            {meio ? 'Continuar a prova' : `Fazer a de ${p.ano}`}
          </Link>
        </div>
        <div className={s.sobre}>{children}</div>
      </div>
    </section>
  );
}
