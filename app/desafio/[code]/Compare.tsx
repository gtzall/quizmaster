'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Character, toCharacter } from '@/components/cast';
import { Options, Reading } from '@/components/quiz/QuestionView';
import { Dots, type KnownChallenge } from '@/components/quiz/Result';
import { Versus, type Side } from '@/components/quiz/Versus';
import { Sheet } from '@/components/ui/Sheet';
import { api, messageOf } from '@/lib/client/api';
import { shareLink } from '@/lib/client/share';
import { REACTIONS } from '@/lib/game/classes';
import type { Comparison } from '@/lib/server/challenges';
import { Why } from '@/components/quiz/Why';
import s from './challenge.module.css';

/** Both answers to every question, side by side. */
export function Compare({ code, data, known, sender, onReload }: { code: string; data: Comparison; known: KnownChallenge | null; sender: boolean; onReload: () => void }) {
  const { questions, by, replies } = data;
  const mine = replies.findIndex(r => r.you);
  const [at, setAt] = useState(Math.max(0, mine));
  const [opened, setOpened] = useState<number | null>(null);
  const [label, setLabel] = useState('Mandar o link');
  const [problem, setProblem] = useState<string | null>(null);
  const reply = replies[at] ?? null;
  const score = (a: (number | null)[]) => a.filter((x, i) => x === questions[i].correct).length;
  const A = score(by.answers);
  const B = reply ? score(reply.answers) : 0;
  const nameA = sender ? 'Você' : (by.nick ?? 'Quem mandou');
  const nameB = reply?.you ? 'Você' : (reply?.nick ?? 'Um amigo');

  const both = reply ? questions.flatMap((q, i) => (by.answers[i] !== q.correct && reply.answers[i] !== q.correct ? [i + 1] : [])) : [];
  const gap = Math.abs(A - B);
  const winner = A > B ? nameA : nameB;
  const title = !reply ? 'Falta alguém responder.' : gap === 0 ? 'Empate.' : `${winner} ganhou por ${gap === 1 ? 'uma questão' : `${gap} questões`}.`;
  const say = !reply
    ? 'Mande o link. Quando a resposta chegar, ela aparece aqui.'
    : both.length === 0
      ? 'Cada questão teve pelo menos um acerto.'
      : both.length === 1
        ? `Os dois erraram a ${both[0]}.`
        : `Os dois erraram a ${both.slice(0, -1).join(', a ')} e a ${both.at(-1)}.`;

  const mood = (won: boolean): Side['state'] => (!reply ? 'waiting' : gap === 0 ? (A ? 'right' : 'wrong') : won ? 'winner' : 'wrong');
  const sideA: Side = { look: toCharacter(by.look), name: nameA, you: sender, score: A, state: mood(A > B) };
  const sideB: Side = { look: toCharacter(reply?.look ?? 'caramelo'), name: reply ? nameB : 'Quem será?', you: reply?.you, score: reply ? B : null, state: reply ? mood(B > A) : 'asleep' };
  // Whoever is looking comes first.
  const youFirst = reply?.you;

  async function react(i: number) {
    if (!reply?.id || !known?.pass) return;
    setProblem(null);
    try {
      await api(`/api/desafios/${code}`, { body: { reply: reply.id, reaction: i }, headers: { 'x-passe': known.pass } });
      onReload();
    } catch (e) {
      setProblem(messageOf(e));
    }
  }

  return (
    <div className={`wrap ${s.page}`}>
      <Versus sides={youFirst ? [sideB, sideA] : [sideA, sideB]} />
      <section className={s.sheet}>
        <h1>{title}</h1>
        <p className='muted'>{say}</p>
        <div className={s.rows}>
          {(youFirst ? [1, 0] : [0, 1]).map(k =>
            k === 1 && !reply ? null : (
              <div key={k}>
                <span>{k ? nameB : nameA}</span>
                <Dots round={{ questions, answers: [] }} answers={k ? reply!.answers : by.answers} upTo={questions.length} onOpen={setOpened} name={`Questões de ${k ? nameB : nameA}`} />
              </div>
            )
          )}
        </div>

        {replies.length > 1 && (
          <ul className={s.people} aria-label='Quem respondeu'>
            {replies.map((r, i) => (
              <li key={i}>
                <button aria-pressed={i === at} onClick={() => setAt(i)}>
                  <Character id={toCharacter(r.look)} size={44} />
                  {r.you ? 'Você' : (r.nick ?? 'Amigo')} <b>{score(r.answers)}</b>
                </button>
              </li>
            ))}
          </ul>
        )}

        {reply?.reaction != null && (
          <p className='note'>
            {reply.you ? 'Você respondeu' : `${nameB} respondeu`}: <strong>{REACTIONS[reply.reaction]}</strong>
          </p>
        )}
        {reply?.you && reply.id && reply.reaction === null && known?.pass && (
          <fieldset className={s.react}>
            <legend>Diga alguma coisa</legend>
            {REACTIONS.map((r, i) => (
              <button key={r} type='button' onClick={() => void react(i)}>
                {r}
              </button>
            ))}
          </fieldset>
        )}
        {problem && (
          <p className='error' role='alert'>
            {problem}
          </p>
        )}

        <div className='stack'>
          {reply && (
            <Link className='btn wide' href='/treino?ja=1'>
              Pedir revanche
            </Link>
          )}
          <button
            className={`btn wide ${reply ? 'soft' : ''}`}
            onClick={async () => {
              const done = await shareLink(`${window.location.origin}/desafio/${code}`, 'As mesmas questões do ENEM para nós dois. Aceita?');
              setLabel(done === 'copied' ? 'Link copiado' : done === 'shared' ? 'Mandado' : done === 'failed' ? 'Copie o endereço desta página' : 'Mandar o link');
            }}
          >
            {reply ? (label === 'Mandar o link' ? 'Desafiar mais alguém' : label) : label}
          </button>
          {!reply && (
            <button className='btn soft wide' onClick={onReload}>
              Ver se já responderam
            </button>
          )}
        </div>
        {reply && <p className={`muted ${s.fine}`}>A revanche são dez questões novas: responda primeiro e mande o link no fim.</p>}
      </section>

      <Sheet open={opened !== null} onClose={() => setOpened(null)} label='Rever questão' tall>
        {opened !== null && (
          <div style={{ display: 'grid', gap: 24, paddingTop: 8 }}>
            <Reading question={questions[opened]} index={opened} />
            <Options
              question={questions[opened]}
              selected={reply?.answers[opened] ?? null}
              reveal
              marker={false}
              onSelect={() => undefined}
              keyboard={false}
              extra={i => (
                <span className={s.marks}>
                  {by.answers[opened] === i && <Character id={toCharacter(by.look)} size={38} label={`${nameA} marcou esta`} />}
                  {reply?.answers[opened] === i && <Character id={toCharacter(reply.look)} size={38} label={`${nameB} marcou esta`} />}
                </span>
              )}
            />
            {(questions[opened].explanation || questions[opened].review) && (
              <div className='note'>
                <Why question={questions[opened]} />
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
