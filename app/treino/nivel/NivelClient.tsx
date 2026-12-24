'use client';

import { useState } from 'react';
import type { CharacterId } from '@/components/cast';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { FromAddress, Host, Setup } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { useSession } from '@/lib/client/useSession';
import { KNOWN_YEARS } from '@/lib/questions/enem';
import {
  isNivel,
  NIVEIS,
  NOME_NIVEL,
  proximoNivel,
  type Nivel,
} from '@/lib/questions/nivel';
import { AREA_OPTIONS, yearOptions } from '@/lib/questions/options';
import { TOPICS } from '@/lib/questions/topics';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';

const COUNT = 10;
const QUEM: Record<Nivel, CharacterId> = {
  facil: 'caramelo',
  media: 'skatista',
  dificil: 'gotica',
  'muito-dificil': 'bruxa',
};

export function NivelClient() {
  const [nivel, setNivel] = useState<Nivel>('facil');
  const [area, setArea] = useState('todas');
  const [topic, setTopic] = useState('tudo');
  const [year, setYear] = useState('any');
  /** Where the next ten go, once these are corrected. */
  const [proximo, setProximo] = useState<Nivel>('facil');
  const { session, waiting, open, play, retry, leave } = useSession('nivel');
  const nomeArea = isEnemArea(area) ? AREA_LABEL[area] : 'Todas as áreas';

  const start = (n: Nivel) => {
    setNivel(n);
    setProximo(n);
    open(
      {
        source: 'nivel',
        mode: 'treino',
        nivel: n,
        area,
        topic: topic === 'tudo' ? undefined : topic,
        year: year === 'any' ? 'any' : Number(year),
        count: COUNT,
      },
      'treino',
      `${NOME_NIVEL[n]}, ${nomeArea.toLowerCase()}`
    );
  };
  return (
    <>
      <FromAddress
        onAsk={p => {
          const n = p.get('nivel');
          const a = p.get('area') ?? 'todas';
          if (isNivel(n)) setNivel(n);
          if (isEnemArea(a)) setArea(a);
          return isNivel(n);
        }}
      />
      <Host
        {...{ session, retry, leave }}
        setup={
          <Setup
            title='Subir de nível'
            lead='Dez questões do ENEM. Com sete certas, as próximas são mais difíceis. Com três ou menos, voltam um nível.'
            who={QUEM[nivel]}
            chosen={NOME_NIVEL[nivel]}
            facts={[nomeArea, `${COUNT} questões`]}
            action='Começar'
            onStart={() => start(nivel)}
            waiting={waiting}
            onResume={play}
          >
            <Choices
              name='nivel'
              legend='Por onde começar'
              options={NIVEIS.map(n => ({ value: n, label: NOME_NIVEL[n] }))}
              value={nivel}
              onChange={setNivel}
            />
            <Choices
              name='area'
              legend='Área'
              options={AREA_OPTIONS}
              value={area}
              onChange={v => {
                setArea(v);
                setTopic('tudo');
              }}
            />
            {isEnemArea(area) && (
              <Choices
                name='assunto'
                legend='Assunto'
                options={[
                  { value: 'tudo', label: 'Um pouco de tudo' },
                  ...TOPICS.filter(t => t.area === area).map(t => ({
                    value: t.id,
                    label: t.label,
                  })),
                ]}
                value={topic}
                onChange={setTopic}
              />
            )}
            <Choices
              name='ano'
              legend='Ano'
              options={[
                { value: 'any', label: 'Qualquer um' },
                ...yearOptions(KNOWN_YEARS),
              ]}
              value={year}
              onChange={setYear}
            />
            <p className='muted'>
              O nível não é opinião nossa: vem do parâmetro de dificuldade que o
              INEP calcula com as respostas de quem fez a prova e publica nos{' '}
              <a
                href='https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/enem'
                target='_blank'
                rel='noreferrer'
              >
                microdados do ENEM
              </a>
              . Dividimos em quatro faixas fixas. Questões de língua estrangeira
              ficam de fora, e as outras bancas não publicam essa medida.
            </p>
          </Setup>
        }
      >
        {(round, run) => {
          // After a refresh the level is the one of the questions on screen.
          const passo =
            NIVEIS.indexOf(proximo) -
            NIVEIS.indexOf(round.questions[0]?.level ?? nivel);
          return (
            <PracticeRunner
              key={run}
              initial={round}
              onExit={leave}
              exitLabel='Escolher outro nível'
              onOutcome={o =>
                setProximo(
                  proximoNivel(
                    round.questions[0]?.level ?? nivel,
                    o.correct,
                    o.total
                  )
                )
              }
              onAgain={() => start(proximo)}
              againLabel={
                passo > 0
                  ? `Subir para ${NOME_NIVEL[proximo].toLowerCase()}`
                  : passo < 0
                    ? `Voltar para ${NOME_NIVEL[proximo].toLowerCase()}`
                    : 'Mais dez deste nível'
              }
            />
          );
        }}
      </Host>
    </>
  );
}
