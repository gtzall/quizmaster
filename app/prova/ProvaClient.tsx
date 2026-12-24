'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Character } from '@/components/cast';
import { ExamRunner } from '@/components/quiz/ExamRunner';
import { Rolling } from '@/components/quiz/Rolling';
import { FromAddress, Go, Host } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { paint } from '@/lib/client/cast';
import { useSession } from '@/lib/client/useSession';
import { SECONDS_PER_QUESTION } from '@/lib/game/scoring';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';
import s from './prova.module.css';

const COUNTS = [
  { value: '10', label: '10', note: 'aquecer' },
  { value: '20', label: '20', note: 'uma hora' },
  { value: '45', label: '45', note: 'uma área inteira' },
  { value: '90', label: '90', note: 'um dia de prova' },
];

export function ProvaClient({ years }: { years: number[] }) {
  const [year, setYear] = useState(String(years[0]));
  const [area, setArea] = useState('todas');
  const [count, setCount] = useState('20');
  const { session, waiting, open, play, retry, leave } = useSession('prova');
  const minutes = Math.round(
    (Number(count) * (isEnemArea(area) ? SECONDS_PER_QUESTION[area] : 190)) / 60
  );
  const areaLabel = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';
  const start = () =>
    open(
      {
        source: 'enem',
        mode: 'prova',
        year: Number(year),
        area,
        count: Number(count),
      },
      'prova',
      `ENEM ${year}, ${areaLabel}`
    );

  return (
    <>
      <FromAddress
        onAsk={p => {
          const asked = p.get('ano') ?? '';
          if (!years.includes(Number(asked))) return false;
          setYear(asked);
          return true;
        }}
      />
      <Host
        {...{ session, retry, leave }}
        setup={
          <div className='wrap page'>
            <header className='head'>
              <h1>Prova</h1>
              <p>
                Questões reais e o relógio correndo no ritmo do exame. A
                correção só aparece quando você entrega.
              </p>
            </header>
            <section className={s.room} style={paint('nerd')}>
              <div className={s.time}>
                <span className={s.who}>
                  <Character
                    id='nerd'
                    size='100%'
                    follow
                    state={minutes > 200 ? 'wrong' : 'idle'}
                  />
                </span>
                <p data-long={minutes > 99}>
                  <Rolling value={minutes} />
                  <span className='sr-only'>{minutes}</span>{' '}
                  <small>minutos no relógio</small>
                </p>
              </div>
              <Go
                chosen={`ENEM ${year}`}
                facts={[areaLabel, `${count} questões`]}
                action='Começar a prova'
                onStart={start}
                waiting={waiting}
                onResume={play}
              />
            </section>
            <div className={s.choices}>
              <Choices
                name='count'
                legend='Quantas questões'
                options={COUNTS}
                value={count}
                onChange={setCount}
              />
              <Choices
                name='area'
                legend='Área'
                options={AREA_OPTIONS}
                value={area}
                onChange={setArea}
              />
              <Choices
                name='year'
                legend='Ano'
                options={yearOptions(years)}
                value={year}
                onChange={setYear}
              />
              <p className='muted'>
                São 3 min 20 s por questão em Natureza e Matemática e 3 minutos
                em Linguagens e Humanas, já descontada a hora da redação. Ela tem
                o lugar dela: <Link href='/redacao'>treine só a redação</Link> ou
                faça o <Link href='/provas/enem'>dia inteiro de prova</Link> com
                as duas.
              </p>
            </div>
          </div>
        }
      >
        {(round, run) => (
          <ExamRunner key={run} initial={round} onExit={leave} />
        )}
      </Host>
    </>
  );
}
