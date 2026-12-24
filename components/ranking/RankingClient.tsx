'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { BadgeStrip } from '@/components/badges/BadgeStrip';
import { Character } from '@/components/cast';
import { Segmented } from '@/components/ui/Segmented';
import { useLook } from '@/lib/client/look';
import { gapText, hitsOf, ranked, sayHits } from '@/lib/game/gap';
import { PERIOD_LABEL, PERIODS, POINTS_PER_HIT, ROBOT_QUESTIONS_PER_DAY, type Period } from '@/lib/game/ranking';
import type { OwnView, RankingView } from '@/lib/server/players';
import { Columns, type ColumnsHandle, type Seat } from './Columns';
import s from './ranking.module.css';
import { seatsOf } from './seats';

const OPTIONS = PERIODS.map(p => ({ value: p, label: PERIOD_LABEL[p] }));

interface Props {
  view: RankingView;
  title: string;
  me: OwnView | null;
  /** The person is in this ranking, even with nothing scored yet. */
  inside: boolean;
  /** What to say while they are not in it. */
  outside: string;
  badges?: boolean;
  /** Beside the list. */
  children?: ReactNode;
  /** Something for the owner of a class to do with each row. */
  rowAction?: { code: string; Button: ComponentType<{ code: string; nick: string }> };
}

export function RankingClient({ view, title, me, inside, outside, badges = true, children, rowAction }: Props) {
  const [period, setPeriod] = useState<Period>('semana');
  const own = useLook();
  const board = view.board[period];
  const list = useMemo(() => ranked(board), [board]);
  const mine = list.find(p => p.you);
  const quiet = view.members?.filter(m => !list.some(p => !p.robot && p.nick === m.nick)) ?? [];
  const when = period === 'semana' ? 'nesta semana' : period === 'mes' ? 'neste mês' : 'neste ano';

  const seats = useMemo(() => {
    const out: Seat[] = seatsOf(board);
    // Your place, waiting, at the foot of the stairs. Never a number you did not earn.
    if (!mine) out.unshift({ key: 'voce-vago', name: 'Você', look: me?.nick ? me.look : own, position: null, hits: 0, you: true, note: inside ? 'acerte uma' : 'fora ainda' });
    return out;
  }, [board, inside, me, mine, own]);

  const [who, setWho] = useState(() => (mine ? mine.nick : 'voce-vago'));
  const found = seats.findIndex(x => x.key === who || (x.you && who === 'voce-vago'));
  const youAt = seats.findIndex(x => x.you);
  const centre = found < 0 ? youAt : found;
  const columns = useRef<ColumnsHandle>(null);
  const seat = seats[centre];
  const leader = seats[seats.length - 1];
  const at = list.findIndex(p => (p.robot ? `robo ${p.nick}` : p.nick) === seat.key);
  const line = at < 0 ? (inside ? `Um acerto ${when} e você entra` : outside) : gapText(list, at);

  return (
    <div className={s.page}>
      <div className={s.first}>
        <header className={s.top}>
          <h1>{title}</h1>
          <p role='status'>{line}</p>
          <Segmented name='periodo' legend='Período' options={OPTIONS} value={period} onChange={setPeriod} />
        {leader && seats.length - 1 - centre > 1 && (
          <button className={s.leader} data-near={seats.length - 1 - centre < 4} onClick={() => columns.current?.goTo(seats.length - 1)}>
            <Character id={leader.look} size={46} />
            <span>
              <b>1º {leader.name}</b>
              <small>{leader.hits.toLocaleString('pt-BR')}</small>
            </span>
          </button>
        )}
        {centre !== youAt && seats.length - 1 - centre <= 1 && (
          <button className={s.leader} data-near={Math.abs(youAt - centre) < 4} onClick={() => columns.current?.goTo(youAt)}>
            <Character id={seats[youAt].look} size={46} />
            <span>Voltar para você</span>
          </button>
        )}
        </header>

        <Columns ref={columns} className={s.stage} seats={seats} centre={centre} onCentre={i => setWho(seats[i].key)} label='Colunas do ranking. Use as setas para andar pelas posições; a lista completa vem depois.' />

        {badges && (
          <div className={s.badges}>
            <BadgeStrip me={me} />
          </div>
        )}
      </div>

      <div className={`wrap ${s.below}`}>
        <section className='card' aria-labelledby='lista'>
          <h2 id='lista'>Do primeiro ao último</h2>
          {list.length === 0 ? (
            <p className='muted'>Ninguém acertou nada ainda {period === 'semana' ? 'nesta semana' : 'neste período'}.</p>
          ) : (
            <ol className={s.list}>
              {list.map(p => (
                <li key={(p.robot ? 'robo ' : '') + p.nick} value={p.position} data-you={p.you}>
                  <b>{p.position}º</b>
                  <Character id={p.look} size={44} />
                  <span>
                    {p.nick} {p.robot && <span className='tag'>robô</span>} {p.you && <span className='tag'>você</span>}
                  </span>
                  <strong>{sayHits(hitsOf(p.points))}</strong>
                  {rowAction && !p.robot && !p.you && <rowAction.Button code={rowAction.code} nick={p.nick} />}
                </li>
              ))}
            </ol>
          )}
          {quiet.length > 0 && (
            <>
              <h3 className={s.quiet}>Na turma, sem acertos {when}</h3>
              <ul className={s.list}>
                {quiet.map(m => (
                  <li key={m.nick} data-you={m.you}>
                    <Character id={m.look} size={44} />
                    <span>
                      {m.nick} {m.you && <span className='tag'>você</span>}
                    </span>
                    {rowAction && !m.you && <rowAction.Button code={rowAction.code} nick={m.nick} />}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className={s.rule}>
            Cada questão conta uma vez por semana, e o servidor confere cada resposta. A semana vira na segunda, no horário de Brasília.
          </p>
        </section>
        <aside className={s.aside}>
          {children}
          {view.robots && (
            <section className={`card ${s.few}`}>
              <h2>{view.people === 0 ? 'Ainda não tem ninguém aqui.' : view.people === 1 ? 'Por enquanto é uma pessoa só.' : `Por enquanto são ${view.people} pessoas.`}</h2>
              <p className='muted'>
                Tilt, Chip e Titã são robôs do site e fazem companhia até a turma chegar. Cada um responde {ROBOT_QUESTIONS_PER_DAY} questões por dia, com a mesma pontaria do{' '}
                <Link href='/duelo'>duelo</Link>.
              </p>
            </section>
          )}
        </aside>
      </div>
      <p className='sr-only'>Cada acerto vale {POINTS_PER_HIT} pontos.</p>
    </div>
  );
}
