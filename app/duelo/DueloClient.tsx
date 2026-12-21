'use client';

import { useState } from 'react';
import { BookletSession } from '@/components/booklet/BookletSession';
import { Bubble } from '@/components/quiz/Bubble';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import { BASE_POINTS, BOT_PROFILES, DIFFICULTIES, MAX_SPEED_BONUS, ROUNDS, type Difficulty } from '@/lib/game/bot';
import { AREA_LABEL } from '@/lib/questions/types';
import { DuelGame } from './DuelGame';
import { RobotFace } from './RobotFace';
import s from './duel.module.css';

// Linguagens has too few short questions for a duel of its own; it comes in the mix.
const SUBJECTS = [
  { value: 'todas', label: 'Um pouco de cada área' },
  ...(['ciencias-humanas', 'ciencias-natureza', 'matematica'] as const).map(a => ({ value: a as string, label: AREA_LABEL[a] })),
  { value: 'opentdb', label: 'Conhecimentos gerais (em inglês)' },
];

export function DueloClient() {
  const [difficulty, setDifficulty] = useState<Difficulty>('medio');
  const [subject, setSubject] = useState('todas');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [run, setRun] = useState(0);
  const { state, retry } = useQuestions(query);
  const label = SUBJECTS.find(o => o.value === subject)?.label ?? '';
  const bot = BOT_PROFILES[difficulty];

  const start = () => {
    setRun(r => r + 1);
    setQuery(subject === 'opentdb' ? { source: 'opentdb', mode: 'duelo', robo: difficulty, count: ROUNDS } : { source: 'duelo', mode: 'duelo', robo: difficulty, area: subject, count: ROUNDS });
    retry();
  };
  const back = () => {
    setQuery(null);
    setRun(0);
  };

  return (
    <BookletSession
      info={{ title: bot.name, lines: [`Robô ${bot.label.toLowerCase()}`, label, `${ROUNDS} rodadas`] }}
      action='Começar o duelo'
      onStart={start}
      run={run}
      ready={state.status === 'ready'}
      error={state.status === 'error' ? state.message : null}
      onRetry={retry}
      onBack={back}
      setup={
        <>
          <fieldset className={s.rivals}>
            <legend>Contra quem?</legend>
            {DIFFICULTIES.map(d => {
              const p = BOT_PROFILES[d];
              return (
                <label key={d} className={`chip ${s.rival}`}>
                  <input type='radio' name='rival' checked={difficulty === d} onChange={() => setDifficulty(d)} />
                  <Bubble on={difficulty === d} />
                  <RobotFace who={d} />
                  <span className='chip-text'>
                    <strong>{p.name}</strong>
                    acerta umas {Math.round(p.accuracy * 10)} em cada 10
                  </span>
                </label>
              );
            })}
          </fieldset>
          <Chips name='subject' legend='Sobre o quê?' min={270} options={SUBJECTS} value={subject} onChange={setSubject} />
          <dl className={s.rules}>
            <div>
              <dt>Pontos</dt>
              <dd>
                {BASE_POINTS} por acerto, mais até {MAX_SPEED_BONUS} pela rapidez. Errou ou estourou o tempo, zero. Vale igual para os dois.
              </dd>
            </div>
            <div>
              <dt>Tempo</dt>
              <dd>De 20 a 45 segundos, conforme o tamanho da questão. Todas são curtas e sem imagem.</dd>
            </div>
            <div>
              <dt>Sem trapaça</dt>
              <dd>O robô decide as respostas antes do duelo. Ele não vê o que você marca, e você só vê a dele depois.</dd>
            </div>
          </dl>
        </>
      }
    >
      {closed =>
        state.status === 'ready' && (
          <DuelGame key={run} questions={state.questions} ticket={state.ticket} robotMs={state.robotMs ?? []} difficulty={difficulty} label={label} notice={state.notice} waiting={closed} onAgain={start} onExit={back} />
        )
      }
    </BookletSession>
  );
}
