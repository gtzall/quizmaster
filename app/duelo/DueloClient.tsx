'use client';

import { useState } from 'react';
import { Character, colourOf } from '@/components/cast';
import { FromAddress, Host, Setup } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { useSession } from '@/lib/client/useSession';
import { BASE_POINTS, BOT_PROFILES, DIFFICULTIES, MAX_SPEED_BONUS, ROUNDS, type Difficulty } from '@/lib/game/bot';
import { AREA_LABEL } from '@/lib/questions/types';
import { DuelGame } from './DuelGame';
import s from './duel.module.css';

// Linguagens has too few short questions for a duel of its own; it comes in the mix.
const SUBJECTS = [
  { value: 'todas', label: 'Um pouco de cada área' },
  ...(['ciencias-humanas', 'ciencias-natureza', 'matematica'] as const).map(a => ({ value: a as string, label: AREA_LABEL[a] })),
  { value: 'opentdb', label: 'Conhecimentos gerais', note: 'em inglês' },
];

export function DueloClient() {
  const [level, setLevel] = useState<Difficulty>('medio');
  const [subject, setSubject] = useState('todas');
  const { session, waiting, open, play, retry, leave } = useSession('duelo');
  const bot = BOT_PROFILES[level];
  const start = (who: Difficulty = level) =>
    open(
      subject === 'opentdb' ? { source: 'opentdb', mode: 'duelo', robo: who, count: ROUNDS } : { source: 'duelo', mode: 'duelo', robo: who, area: subject, count: ROUNDS },
      'duelo',
      `Duelo contra ${BOT_PROFILES[who].name}`
    );
  /** A round kept from before says in its label who the rival was. */
  const rivalOf = (label: string) => DIFFICULTIES.find(d => label.endsWith(BOT_PROFILES[d].name)) ?? level;

  return (
    <>
      <FromAddress
        onAsk={p => {
          const who = DIFFICULTIES.find(d => d === p.get('robo'));
          if (who) setLevel(who);
          return !!who;
        }}
      />
      <Host
        {...{ session, retry, leave }}
        setup={
          <Setup
            title='Duelo'
            lead='Mesma questão e mesmo relógio para os dois. Os três são robôs do site.'
            who={bot.look}
            state='waiting'
            chosen={bot.name}
            facts={[`acerta umas ${Math.round(bot.accuracy * 10)} em cada 10`, `${ROUNDS} rodadas`]}
            action={`Enfrentar ${bot.name}`}
            onStart={() => start()}
            waiting={waiting}
            onResume={play}
          >
            <fieldset className={s.rivals}>
              <legend>Contra quem?</legend>
              {DIFFICULTIES.map(d => {
                const p = BOT_PROFILES[d];
                return (
                  <label key={d} data-on={level === d} style={{ '--c': colourOf(p.look) } as React.CSSProperties}>
                    <input type='radio' name='rival' checked={level === d} onChange={() => setLevel(d)} />
                    <Character id={p.look} size='78%' state={level === d ? 'right' : 'idle'} />
                    <span>
                      {p.name}
                      <small>robô {p.label.toLowerCase()}</small>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <Choices name='subject' legend='Sobre o quê?' options={SUBJECTS} value={subject} onChange={setSubject} />
            <p className='muted' style={{ maxWidth: '58ch' }}>
              Cada acerto vale {BASE_POINTS} pontos, mais até {MAX_SPEED_BONUS} pela rapidez. O robô decide as respostas antes do duelo: ele não vê o que você marca.
            </p>
          </Setup>
        }
      >
        {(round, run) => <DuelGame key={run} initial={round} difficulty={rivalOf(round.label)} onAgain={() => start(rivalOf(round.label))} onExit={leave} />}
      </Host>
    </>
  );
}
