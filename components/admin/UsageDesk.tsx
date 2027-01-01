'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { Choices } from '@/components/ui/Segmented';
import { AS_MEDIDAS, MEDIDAS, type Dia, type Medida } from '@/lib/uso';
import s from './desk.module.css';
import u from './usage.module.css';

const dizer = (d: string, month: 'long' | 'short' = 'long') => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month, timeZone: 'UTC' }).replace('.', '');
const de = (d: Dia, m: Medida) => (d.medido ? d[m] : 0);
/** The top of the scale: the next 1, 2, 3 or 5 with zeros, never below 5, so one round does not look like a crowd. */
const teto = (max: number) => {
  if (max <= 5) return 5;
  const dez = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 3, 5, 10].map(k => k * dez).find(t => t >= max)!;
};

/** One measure at a time, a column for each day, and the same numbers in a table. */
export function UsageDesk({ dias }: { dias: Dia[] }) {
  const [medida, setMedida] = useState<Medida>('rodadas');
  const [i, setI] = useState(dias.length - 1);
  const total = (m: Medida) => dias.reduce((n, d) => n + de(d, m), 0);
  /** The same account studies on many days, so adding up the days would count it again and again. */
  const resumo = (m: Medida) => (m === 'ativas' || m === 'voltaram' ? `no máximo ${Math.max(...dias.map(d => de(d, m)))} num dia` : `${total(m)} no período`);
  const medidos = dias.filter(d => d.medido).length;
  const primeiro = dias.find(d => d.medido);
  const topo = teto(Math.max(...dias.map(d => de(d, medida))));
  const visto = dias[i];
  const quando = i === dias.length - 1 ? 'hoje, até agora' : dizer(visto.dia);
  const valor = visto.medido ? String(visto[medida]) : 'sem medida';

  return (
    <div className={s.desk}>
      <section className={s.progress} aria-label='Período'>
        <h2>Últimos {dias.length} dias</h2>
        <Link href='/admin'>Voltar para a moderação</Link>
      </section>
      {!primeiro ? (
        <p className='note'>Ainda não há nada contado. Os números aparecem aqui depois das primeiras rodadas.</p>
      ) : (
        <>
          {medidos < dias.length && <p className='note'>A contagem começou em {dizer(primeiro.dia)}. Antes disso não há número, o que é diferente de zero.</p>}
          <Choices name='medida' legend='O que ver' options={AS_MEDIDAS.map(m => ({ value: m, label: MEDIDAS[m].nome, note: resumo(m) }))} value={medida} onChange={setMedida} />
          <section className={`card ${u.grafico}`} aria-labelledby='medida'>
            <h2 id='medida'>{MEDIDAS[medida].nome}</h2>
            <p className='muted'>{MEDIDAS[medida].diz}</p>
            <p className={u.valor}>
              <strong data-sem={!visto.medido}>{valor}</strong> <span>{quando}</span>
            </p>
            <div className={u.area} style={{ '--n': dias.length } as CSSProperties}>
              <span className={u.topo} aria-hidden='true'>
                {topo}
              </span>
              <div className={u.colunas} aria-hidden='true'>
                {dias.map((d, k) => (
                  <i key={d.dia} data-visto={k === i} data-sem={!d.medido} style={{ '--v': de(d, medida) / topo } as CSSProperties} />
                ))}
              </div>
              {/* The whole chart is one slider: a finger, a mouse or the arrow keys pick the day. */}
              <input
                type='range'
                min={0}
                max={dias.length - 1}
                value={i}
                aria-label={`Dia, ${MEDIDAS[medida].nome}`}
                aria-valuetext={`${quando}: ${valor}`}
                onChange={e => setI(Number(e.target.value))}
                onPointerMove={e => {
                  if (e.pointerType !== 'mouse') return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setI(Math.max(0, Math.min(dias.length - 1, Math.floor(((e.clientX - r.left) / r.width) * dias.length))));
                }}
              />
            </div>
            <p className={u.pontas} aria-hidden='true'>
              <span>{dizer(dias[0].dia, 'short')}</span>
              <span>{dizer(dias[Math.floor(dias.length / 2)].dia, 'short')}</span>
              <span>hoje</span>
            </p>
          </section>
          <details>
            <summary>Ver em tabela</summary>
            <div className={u.rolar} tabIndex={0} role='region' aria-label='Tabela de uso por dia'>
              <table>
                <thead>
                  <tr>
                    <th scope='col'>Dia</th>
                    {AS_MEDIDAS.map(m => (
                      <th scope='col' key={m}>
                        {MEDIDAS[m].nome}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...dias].reverse().map(d => (
                    <tr key={d.dia}>
                      <th scope='row'>{dizer(d.dia, 'short')}</th>
                      {d.medido ? AS_MEDIDAS.map(m => <td key={m}>{d[m]}</td>) : <td colSpan={AS_MEDIDAS.length}>sem medida</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <p className='muted'>
            Os totais são gravados de tempos em tempos para gastar pouco do banco. Se o servidor desligar no meio, alguns minutos se perdem: o número real pode ser um pouco maior. Dias no horário de Brasília,
            guardados por 180 dias.
          </p>
        </>
      )}
    </div>
  );
}
