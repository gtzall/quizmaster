'use client';

import { useState } from 'react';
import { PracticeRunner } from '@/components/quiz/PracticeRunner';
import { FromAddress, Host, Setup } from '@/components/quiz/Setup';
import { Choices } from '@/components/ui/Segmented';
import { nextFirst, tookFirst } from '@/lib/client/firsts';
import { useSession, type QuestionQuery } from '@/lib/client/useSession';
import { AREA_OPTIONS } from '@/lib/questions/options';
import { TOPICS, topicById } from '@/lib/questions/topics';
import { isEnemArea } from '@/lib/questions/types';

const SUBJECTS = [...AREA_OPTIONS, { value: 'opentdb', label: 'Conhecimentos gerais', note: 'em inglês' }];
const COUNT = 10;

export function TreinoClient() {
  const [area, setArea] = useState('todas');
  const [topic, setTopic] = useState('tudo');
  const { session, waiting, open, play, hold, retry, leave } = useSession('treino');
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
          if (!t && !p.has('ja')) return false;
          if (t) {
            setArea(t.area);
            setTopic(t.id);
          }
          if (!hold()) start(t?.area ?? 'todas', t?.id ?? 'tudo');
          return true;
        }}
      />
      <Host
        {...{ session, retry, leave }}
        setup={
          <Setup
            title='Treino'
            lead='Dez questões, e a correção sai na hora. Cabe nos quinze minutos antes da aula.'
            who='skatista'
            chosen={label}
            facts={[`${COUNT} questões`, area === 'opentdb' ? 'Open Trivia DB' : 'provas de 2009 a 2023']}
            action='Começar'
            onStart={() => start(area, topic)}
            waiting={waiting}
            onResume={play}
          >
            <Choices
              name='area'
              legend='Área'
              options={SUBJECTS}
              value={area}
              onChange={v => {
                setArea(v);
                setTopic('tudo');
              }}
            />
            {isEnemArea(area) && <Choices name='assunto' legend='Assunto' options={[{ value: 'tudo', label: 'Um pouco de tudo' }, ...TOPICS.filter(t => t.area === area).map(t => ({ value: t.id, label: t.label }))]} value={topic} onChange={setTopic} />}
          </Setup>
        }
      >
        {(round, run) => <PracticeRunner key={run} initial={round} onExit={leave} exitLabel='Escolher outro treino' onAgain={() => start(area, topic)} />}
      </Host>
    </>
  );
}
