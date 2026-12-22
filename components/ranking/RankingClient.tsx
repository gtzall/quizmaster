'use client';

import Link from 'next/link';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Character } from '@/components/cast';
import { Bubble } from '@/components/quiz/Bubble';
import { Rolling } from '@/components/quiz/Rolling';
import { PERIOD_LABEL, PERIODS, POINTS_PER_HIT, ROBOT_QUESTIONS_PER_DAY, type Period, type Placed } from '@/lib/game/ranking';
import type { RankingView } from '@/lib/server/players';
import { Pencils, type PencilsHandle } from './Pencils';
import s from './ranking.module.css';

const hits = (points: number) => {
  const n = Math.ceil(points / POINTS_PER_HIT);
  return n === 1 ? 'uma questão certa' : `${n} questões certas`;
};
const pts = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'ponto' : 'pontos'}`;
const WHEN: Record<Period, string> = { semana: 'esta semana', mes: 'este mês', ano: 'este ano' };

/** The story of the person in the centre, as someone would tell it. */
export function gapText(list: Placed[], i: number, period: Period): string {
  const p = list[i];
  const me = list.find(x => x.you);
  if (p.you || !me) {
    const above = list.slice(0, i).findLast(x => x.points > p.points);
    const tied = list.filter(x => x !== p && x.points === p.points && p.points > 0);
    const who = p.you ? 'Você' : p.nick;
    if (!above) return p.points === 0 ? 'Ninguém pontuou ainda. Uma questão certa já põe alguém na frente.' : tied.length ? `${who} divide a ponta com ${tied[0].nick}.` : `${who} está na frente ${WHEN[period]}.`;
    const gap = above.points - p.points;
    // One more hit than a tie needs, because passing is what counts.
    return `Faltam ${pts(gap)} para ${p.you ? 'você alcançar' : 'alcançar'} ${above.nick}. São ${hits(gap)}.`;
  }
  const gap = p.points - me.points;
  if (gap === 0) return `${p.nick} e você estão empatados.`;
  return gap > 0 ? `${p.nick} está ${pts(gap)} na sua frente. Dá ${hits(gap)}.` : `${p.nick} está ${pts(-gap)} atrás de você.`;
}

export function RankingClient({ initial, title, children }: { initial: RankingView; title: string; children?: ReactNode }) {
  const [period, setPeriod] = useState<Period>('semana');
  const list = initial.board[period];
  const mine = list.findIndex(p => p.you);
  const [nick, setNick] = useState(() => (list.find(p => p.you) ?? list[Math.min(1, list.length - 1)])?.nick);
  const pencils = useRef<PencilsHandle>(null);
  const centre = Math.max(0, list.findIndex(p => p.nick === nick));
  const p = list[centre];
  const text = useMemo(() => (p ? gapText(list, centre, period) : ''), [centre, list, p, period]);

  // Places nobody took yet are drawn empty, never filled with made-up people.
  const vacant = [...(mine < 0 ? [{ name: 'Você', note: 'lugar vago', href: '#entrar' }] : []), ...['Um amigo', 'Outro amigo', 'Mais alguém'].slice(0, mine < 0 ? 2 : 3).map(name => ({ name, note: 'lugar vago', href: '/turma' }))];

  const change = (to: Period) => {
    setPeriod(to);
    // Follow the same person to their new seat. A very long list may have left them out.
    const i = Math.max(0, initial.board[to].findIndex(x => x.nick === nick));
    requestAnimationFrame(() => pencils.current?.goTo(i));
  };

  return (
    <>
      <section className={s.stage} aria-label={title}>
        <p className={s.giant} aria-hidden='true' key={period}>
          {PERIOD_LABEL[period]}
        </p>
        <fieldset className={s.periods}>
          <legend className='sr-only'>Período</legend>
          {PERIODS.map((o, i) => (
            <label key={o} className='chip'>
              <input type='radio' name='period' checked={period === o} onChange={() => change(o)} />
              <Bubble letter={'ABC'[i]} on={period === o} />
              <span className='chip-text'>{PERIOD_LABEL[o]}</span>
            </label>
          ))}
        </fieldset>
        <Pencils ref={pencils} list={list} centre={centre} onCentre={useCallback((i: number) => setNick(list[i].nick), [list])} vacant={vacant} />
        <div className={s.desk}>
          <div className={s.story}>
            <p className={s.place} aria-hidden='true'>
              <Rolling value={p?.position ?? 0} />º
            </p>
            <p className={s.gap} role='status'>
              <strong>{p?.nick}</strong>
              {p?.robot && <span className={s.robot}>robô</span>}
              <span className='sr-only'>, {p?.position}º lugar. </span>
              <span className={s.sentence}>{text}</span>
            </p>
            {mine >= 0 && mine !== centre ? (
              <button className='btn btn-small' onClick={() => pencils.current?.goTo(mine)}>
                Voltar para mim
              </button>
            ) : (
              <Link className='btn btn-small' href='/treino'>
                {mine < 0 ? 'Fazer um treino' : 'Ganhar pontos'}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className={`wrap ${s.below}`}>
        <section aria-labelledby='lista'>
          <h2 id='lista' className={s.h2}>
            {PERIOD_LABEL[period]}, do primeiro ao último
          </h2>
          <ol className={s.list}>
            {list.map(x => (
              <li key={x.nick} data-you={x.you} value={x.position}>
                <span className={s.num}>{x.position}º</span>
                <Character id={x.look} size={40} />
                <span>
                  {x.nick}
                  {x.robot && <span className={s.robot}>robô</span>}
                  {x.you && <span className={s.robot}>você</span>}
                </span>
                <strong>{pts(x.points)}</strong>
              </li>
            ))}
          </ol>
          <p className={s.rule}>
            Cada questão certa vale {POINTS_PER_HIT} pontos, uma vez por semana. O servidor confere cada resposta. A semana vira na segunda, no horário de
            Brasília.
          </p>
        </section>
        <aside className={s.aside} id='entrar'>
          {initial.robots && (
            <div className={s.few}>
              <h2 className={s.h2}>{initial.people === 0 ? 'Ainda não tem ninguém aqui.' : initial.people === 1 ? 'Só tem uma pessoa aqui.' : `Por enquanto são ${initial.people} pessoas.`}</h2>
              <p>
                Rabisco, Grafite e Nanquim são robôs do site e fazem companhia enquanto a turma não chega. Cada um responde {ROBOT_QUESTIONS_PER_DAY}{' '}
                questões por dia, com a mesma pontaria do <Link href='/duelo'>duelo</Link>.
              </p>
            </div>
          )}
          {children}
        </aside>
      </div>
    </>
  );
}
