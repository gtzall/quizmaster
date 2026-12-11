'use client';

import { useState } from 'react';
import { ErrorState, QuestionSkeleton } from '@/components/quiz/States';
import { Chips } from '@/components/setup/Chips';
import { useQuestions, type QuestionQuery } from '@/lib/client/useQuestions';
import {
  BASE_POINTS,
  BOT_PROFILES,
  DIFFICULTIES,
  MAX_SPEED_BONUS,
  ROUND_MS,
  ROUNDS,
  type Difficulty,
} from '@/lib/game/bot';
import { AREA_OPTIONS } from '@/lib/questions/options';
import { DuelGame } from './DuelGame';
import s from './duel.module.css';

const SUBJECTS = [
  ...AREA_OPTIONS.map(o => ({
    ...o,
    label: o.value === 'todas' ? 'ENEM, todas as áreas' : o.label,
  })),
  { value: 'opentdb', label: 'Conhecimentos gerais (em inglês)' },
];

export function DueloClient() {
  const [difficulty, setDifficulty] = useState<Difficulty>('medio');
  const [subject, setSubject] = useState('todas');
  const [query, setQuery] = useState<QuestionQuery | null>(null);
  const [game, setGame] = useState(0);
  const { state, retry } = useQuestions(query);

  const start = () => {
    setGame(g => g + 1);
    setQuery(
      subject === 'opentdb'
        ? { source: 'opentdb', count: ROUNDS }
        : { source: 'enem', year: 'any', area: subject, count: ROUNDS }
    );
    retry();
  };

  if (!query) {
    return (
      <div className='sheet'>
        <h2 style={{ fontSize: 30, marginBottom: 14 }}>Escolha o adversário</h2>
        <div className={s.levels}>
          {DIFFICULTIES.map(d => {
            const p = BOT_PROFILES[d];
            return (
              <button
                key={d}
                type='button'
                className={s.level}
                aria-pressed={difficulty === d}
                onClick={() => setDifficulty(d)}
              >
                <strong>{p.name}</strong>
                {p.label}: acerta cerca de {Math.round(p.accuracy * 100)}% e
                responde entre {p.minMs / 1000} e {p.maxMs / 1000} segundos.
              </button>
            );
          })}
        </div>
        <Chips
          name='subject'
          legend='Questões do duelo'
          options={SUBJECTS}
          value={subject}
          onChange={setSubject}
        />

        <h2 style={{ fontSize: 26, margin: '8px 0 10px' }}>Regras</h2>
        <ol className={s.rules}>
          <li>
            São {ROUNDS} rodadas. Em cada uma, você e o robô respondem a mesma
            questão, com {ROUND_MS / 1000} segundos para cada um.
          </li>
          <li>
            Acertou: {BASE_POINTS} pontos, mais até {MAX_SPEED_BONUS} de bônus
            pela rapidez. Errou ou o tempo acabou: zero. A regra vale igual para
            os dois.
          </li>
          <li>
            O robô decide todas as respostas antes do duelo começar. Ele não vê
            o que você marca.
          </li>
          <li>
            Você só vê a resposta dele depois de marcar a sua. Ganha quem somar
            mais pontos.
          </li>
        </ol>
        <button className='btn btn-pen' onClick={start}>
          Começar o duelo
        </button>
      </div>
    );
  }
  if (state.status === 'error')
    return (
      <ErrorState
        message={state.message}
        onRetry={retry}
        onBack={() => setQuery(null)}
      />
    );
  if (state.status !== 'ready') return <QuestionSkeleton />;
  const label = SUBJECTS.find(o => o.value === subject)?.label ?? '';
  return (
    <DuelGame
      key={game}
      questions={state.questions}
      difficulty={difficulty}
      label={label}
      notice={state.notice}
      onExit={() => setQuery(null)}
    />
  );
}
