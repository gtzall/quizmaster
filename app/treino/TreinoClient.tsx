'use client';

import { useEffect, useState } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { FromAddress, Go, Host } from '@/components/quiz/Setup';
import { QuestionSkeleton } from '@/components/quiz/States';
import { Choices } from '@/components/ui/Segmented';
import { paint } from '@/lib/client/cast';
import { nextFirst, tookFirst } from '@/lib/client/firsts';
import { useSession, type QuestionQuery } from '@/lib/client/useSession';
import { TOPICS, topicById } from '@/lib/questions/topics';
import { AREA_LABEL, isEnemArea } from '@/lib/questions/types';
import s from './treino.module.css';

/** Each area is somebody of the class. */
const SUBJECTS: { value: string; label: string; short: string; who: CharacterId; note?: string }[] = [
  { value: 'todas', label: 'Todas as áreas', short: 'Todas', who: 'skatista' },
  { value: 'linguagens', label: AREA_LABEL.linguagens, short: 'Linguagens', who: 'estilosa' },
  { value: 'ciencias-humanas', label: AREA_LABEL['ciencias-humanas'], short: 'Humanas', who: 'gotica' },
  { value: 'ciencias-natureza', label: AREA_LABEL['ciencias-natureza'], short: 'Natureza', who: 'pombo' },
  { value: 'matematica', label: AREA_LABEL.matematica, short: 'Matemática', who: 'nerd' },
  { value: 'opentdb', label: 'Conhecimentos gerais', short: 'Gerais', who: 'descolado', note: 'em inglês' },
];
const COUNT = 10;
/** The mark that page.tsx leaves while the scripts come. */
const opened = () => document.documentElement.removeAttribute('data-abrindo');

export function TreinoClient() {
  const [area, setArea] = useState('todas');
  const [topic, setTopic] = useState('tudo');
  const { session, waiting, open, play, hold, retry, leave } = useSession('treino');
  useEffect(() => {
    if (session.status !== 'setup') opened();
    return opened;
  }, [session.status]);
  const subject = topicById(topic);
  const label = subject?.label ?? SUBJECTS.find(o => o.value === area)?.label ?? '';

  const start = (area: string, topicId: string) => {
    const t = topicById(topicId);
    // A newcomer starts with the questions that come with an explanation.
    const first = !t && area === 'todas' ? nextFirst() : null;
    const query: QuestionQuery = first !== null
      ? { source: 'primeiras', mode: 'treino', parte: first, count: COUNT }
      : t
      ? { source: 'assunto', mode: 'treino', topic: t.id, count: COUNT }
      : area === 'opentdb'
        ? { source: 'opentdb', mode: 'treino', count: COUNT }
        : { source: 'enem', mode: 'treino', year: 'any', area, count: COUNT };
    open(query, 'treino', `Treino, ${(t?.label ?? SUBJECTS.find(o => o.value === area)?.label ?? '').toLowerCase()}`, () => first !== null && tookFirst(first));
  };

  return (
    <>
      <FromAddress
        onAsk={p => {
          const t = topicById(p.get('assunto') ?? undefined);
          if (!t && !p.has('ja')) {
            opened();
            return false;
          }
          if (t) {
            setArea(t.area);
            setTopic(t.id);
          }
          if (hold()) opened();
          else start(t?.area ?? 'todas', t?.id ?? 'tudo');
          return true;
        }}
      />
      <Host
        {...{ session, retry, leave }}
        setup={
          <>
            <div className='abrindo'>
              <QuestionSkeleton />
            </div>
            <div className='wrap page escolhas'>
              <header className='head'>
                <h1>Treino</h1>
                <p>Dez questões, e a correção sai na hora. Cabe nos quinze minutos antes da aula.</p>
              </header>
              <fieldset className={s.team}>
                <legend className='sr-only'>Área</legend>
                {SUBJECTS.map(o => (
                  <label key={o.value} data-on={area === o.value} style={paint(o.who)}>
                    <input
                      type='radio'
                      name='area'
                      checked={area === o.value}
                      onChange={() => {
                        setArea(o.value);
                        setTopic('tudo');
                      }}
                    />
                    <span className={s.who}>
                      <Character id={o.who} size='100%' follow state={area === o.value ? 'right' : 'idle'} />
                    </span>
                    <span className={s.name}>
                      {o.short}
                      {o.note && <small>{o.note}</small>}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className={s.bar}>
                <Go chosen={label} facts={[`${COUNT} questões`, area === 'opentdb' ? 'Open Trivia DB, em inglês' : 'provas de 2009 a 2023']} action='Começar' onStart={() => start(area, topic)} waiting={waiting} onResume={play} />
              </div>
              {isEnemArea(area) && <Choices name='assunto' legend='Assunto' options={[{ value: 'tudo', label: 'Um pouco de tudo' }, ...TOPICS.filter(t => t.area === area).map(t => ({ value: t.id, label: t.label }))]} value={topic} onChange={setTopic} />}
            </div>
          </>
        }
      >
        {(round, run) => <PracticeRunner key={run} initial={round} onExit={leave} exitLabel='Escolher outro treino' onAgain={() => start(area, topic)} />}
      </Host>
    </>
  );
}
