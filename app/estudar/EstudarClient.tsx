'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Character, type CharacterId } from '@/components/cast';
import { vezes } from '@/components/provas/texto';
import { caminho } from '@/lib/acervo/folha';
import { paint } from '@/lib/client/cast';
import { abertas, marcadas, type Folha } from '@/lib/client/folhas';
import { useFavoritos } from '@/lib/client/favoritos';
import { useLook } from '@/lib/client/look';
import { readWaiting, type SavedRound } from '@/lib/client/saved';
import { redacaoAberta } from '@/lib/client/redacoes';
import { useAccount } from '@/lib/client/account';
import { useMe } from '@/lib/client/useMe';
import { linhasDe } from '@/lib/redacao/linhas';
import type { Redacao } from '@/lib/redacao/tipos';
import { Pagina } from '@/components/redacao/Pagina';
import { dayOf } from '@/lib/game/ranking';
import { topicById } from '@/lib/questions/topics';
import s from './estudar.module.css';

const MODES: { href: string; who: CharacterId; title: string; line: string }[] =
  [
    {
      href: '/treino',
      who: 'skatista',
      title: 'Treino',
      line: 'Dez questões, por área ou assunto',
    },
    {
      href: '/provas',
      who: 'nerd',
      title: 'Provas',
      line: 'Fuvest, ITA, Provão, ENEM e mais',
    },
    {
      href: '/prova',
      who: 'descolado',
      title: 'Simulado',
      line: 'ENEM na tela, com relógio',
    },
    {
      href: '/treino/nivel',
      who: 'bruxa',
      title: 'Nível',
      line: 'Da fácil à muito difícil',
    },
    {
      href: '/estudo',
      who: 'gotica',
      title: 'Sem relógio',
      line: 'No seu tempo, com a resposta à mão',
    },
    {
      href: '/quizzes',
      who: 'estilosa',
      title: 'Quizzes',
      line: 'Feitos por quem estuda aqui',
    },
  ];

const WHERE: Record<string, string> = {
  treino: '/treino',
  estudo: '/estudo',
  prova: '/prova',
  duelo: '/duelo',
  revisao: '/revisao',
  favoritas: '/favoritos',
};
const pathOf = (r: SavedRound) =>
  WHERE[r.slot] ??
  (r.slot.startsWith('desafio-')
    ? `/desafio/${r.slot.slice(8)}`
    : r.slot.startsWith('quiz-')
      ? `/quizzes/${r.slot.slice(5)}`
      : null);

export function EstudarClient() {
  const look = useLook();
  const { me } = useMe();
  const { lista: favoritos } = useFavoritos();
  const [left, setLeft] = useState<SavedRound | null>(null);
  const [folha, setFolha] = useState<Folha | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    setLeft(readWaiting().find(pathOf) ?? null);
    setFolha(
      Object.values(abertas()).sort((a, b) => b.aberta - a.aberta)[0] ?? null
    );
  }, []);

  const { user, ready } = useAccount();
  const [redacao, setRedacao] = useState<Redacao | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after mount
    if (ready) setRedacao(redacaoAberta(user?.id ?? null));
  }, [ready, user]);

  const today = dayOf(new Date());
  const slips = useMemo(() => Object.values(me?.slips ?? {}), [me]);
  const weak = useMemo(() => {
    const n = new Map<string, number>();
    for (const x of slips)
      if (x.topic) n.set(x.topic, (n.get(x.topic) ?? 0) + 1);
    return [...n]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .flatMap(([id, times]) =>
        topicById(id) ? [{ ...topicById(id)!, times }] : []
      );
  }, [slips]);
  const due = me?.due.length ?? 0;
  const nextDue = slips
    .map(x => x.due)
    .filter(d => d > today)
    .sort()[0];

  // The one thing to do now: what was left halfway, then what is due, then ten new ones.
  const now = left
    ? {
        title: 'Você parou no meio.',
        line: `${left.label}: ${left.answers.filter(a => a !== null).length} de ${left.questions.length} respondidas.`,
        href: pathOf(left)!,
        action: 'Continuar',
        state: 'waiting' as const,
      }
    : folha
      ? {
          title: 'Você parou no meio.',
          line: `${folha.titulo}: ${vezes(marcadas(folha), 'marcada', 'marcadas')} no cartão.`,
          href: caminho(folha.prova),
          action: 'Continuar',
          state: 'waiting' as const,
        }
      : due
        ? {
            title:
              due === 1
                ? 'Uma questão voltou hoje.'
                : `${due} questões voltaram hoje.`,
            line: 'Você errou da outra vez. Vamos ver agora.',
            href: '/revisao',
            action: 'Revisar',
            state: 'thinking' as const,
          }
        : {
            title: 'Dez questões agora?',
            line: 'Um pouco de cada área, com a correção na hora.',
            href: '/treino?ja=1',
            action: 'Começar',
            state: 'idle' as const,
          };

  return (
    <div className='wrap page'>
      <h1 className='sr-only'>Estudar</h1>
      <section className={s.now} style={paint(look)} aria-busy={!me}>
        <div className={s.who}>
          <Character
            id={look}
            state={now.state}
            size='100%'
            follow
            worn={me?.view?.worn}
          />
        </div>
        <div className={s.say}>
          <h2>{now.title}</h2>
          <p>{now.line}</p>
          <div className='row'>
            <Link className='btn' href={now.href}>
              {now.action}
            </Link>
            {now.href !== '/treino?ja=1' && (
              <Link className={`btn ${s.clear}`} href='/treino?ja=1'>
                Dez novas
              </Link>
            )}
          </div>
        </div>
      </section>

      <ul className={s.facts}>
        <li>
          <b>{me ? me.streak : ''}</b>
          <span>{me?.streak === 1 ? 'dia seguido' : 'dias seguidos'}</span>
          <small>
            {!me
              ? ''
              : me.streak === 0
                ? 'Uma questão hoje já conta.'
                : me.view && me.view.points.semana === 0
                  ? 'Responda uma hoje para não parar.'
                  : 'Volte amanhã para continuar.'}
          </small>
        </li>
        <li>
          <b>{me ? slips.length : ''}</b>
          <span>na revisão</span>
          <small>
            {!me
              ? ''
              : slips.length === 0
                ? 'O que você errar vem para cá.'
                : due
                  ? `${due} para hoje.`
                  : nextDue
                    ? 'Em dia. Voltam nos próximos dias.'
                    : ''}
          </small>
          <Link href='/revisao' aria-label='Abrir a revisão' />
        </li>
        <li>
          <b>{favoritos ? favoritos.length : ''}</b>
          <span>{favoritos?.length === 1 ? 'favorito' : 'favoritos'}</span>
          <small>Provas, questões e quizzes com a fita.</small>
          <Link href='/favoritos' aria-label='Abrir os favoritos' />
        </li>
      </ul>

      {weak.length > 0 && (
        <section className={s.block} aria-labelledby='fracos'>
          <h2 id='fracos'>Onde você mais erra</h2>
          <ul className={s.weak}>
            {weak.map(t => (
              <li key={t.id}>
                <Link href={`/treino?assunto=${t.id}`}>
                  {t.label}
                  <small>
                    {t.times === 1 ? 'uma guardada' : `${t.times} guardadas`}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={s.block} aria-labelledby='jeitos'>
        <h2 id='jeitos'>Outros jeitos de estudar</h2>
        <Link className={s.redacao} style={paint('pombo')} href={redacao ? `/redacao/folha?id=${redacao.id}` : '/redacao'}>
          <span className={s.dela}>
            <strong>Redação</strong>
            <small>{redacao ? 'Você tem uma no meio. Continue de onde parou.' : 'Temas que caíram no ENEM, 30 linhas e a revisão pelas cinco competências'}</small>
          </span>
          <span className={s.carta} aria-hidden='true'>
            <Character id='pombo' size='100%' follow />
            <span>
              <Pagina linhas={redacao?.modo === 'tela' ? linhasDe(redacao.texto, redacao.letra) : []} cabe={redacao?.letra ?? 80} />
            </span>
          </span>
        </Link>
        <ul className={s.modes}>
          {MODES.map(m => (
            <li key={m.href} style={paint(m.who)}>
              <Link href={m.href}>
                <span className={s.bust}>
                  <Character id={m.who} size='100%' follow />
                </span>
                <span className={s.label}>
                  {m.title}
                  <small>{m.line}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
