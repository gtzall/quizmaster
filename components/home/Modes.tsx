'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, ViewTransition, type MouseEvent } from 'react';
import { Bubble } from '@/components/quiz/Bubble';
import { isTyping } from '@/components/quiz/QuestionView';
import { reducedMotion } from '@/lib/client/cor';
import s from './home.module.css';

const MODES = [
  { letter: 'A', href: '/prova', title: 'Fazer uma prova', detail: 'Você escolhe o ano e a área. Relógio no ritmo do exame, cartão-resposta e correção só no fim.' },
  { letter: 'B', href: '/treino', title: 'Treinar dez questões', detail: 'Marcou, corrigiu. Cabe nos quinze minutos antes da aula.' },
  { letter: 'C', href: '/estudo', title: 'Estudar sem relógio', detail: 'Volte, avance e veja o gabarito quando quiser.' },
  { letter: 'D', href: '/duelo', title: 'Duelar com um robô', detail: 'Dez questões curtas, o mesmo tempo para os dois. Ele também erra.' },
  { letter: 'E', href: '/quizzes', title: 'Abrir um quiz da turma', detail: 'Feito por quem estuda aqui. Ou monte o seu.' },
];

/** The home page question: five alternatives, each one a way to study. */
export function Modes() {
  const router = useRouter();
  const [picked, setPicked] = useState<number | null>(null);
  const going = useRef(0);

  useEffect(() => () => window.clearTimeout(going.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || e.key.length !== 1) return;
      const i = Math.max('12345'.indexOf(e.key), 'abcde'.indexOf(e.key.toLowerCase()));
      if (i < 0) return;
      setPicked(i);
      router.push(MODES[i].href);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  function pick(e: MouseEvent, i: number) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0 || reducedMotion()) return;
    e.preventDefault();
    window.clearTimeout(going.current);
    setPicked(i);
    // Long enough to see the pen fill the bubble.
    going.current = window.setTimeout(() => router.push(MODES[i].href), 330);
  }

  return (
    <ol className={s.modes}>
      {MODES.map((m, i) => (
        <li key={m.letter}>
          <Link href={m.href} className={s.mode} onClick={e => pick(e, i)}>
            <ViewTransition name={`modo-${m.letter}`} share='modo' default='none'>
              <Bubble letter={m.letter} on={picked === i} className={s.modeBubble} />
            </ViewTransition>
            <span className={s.modeTitle}>{m.title}</span>
            <span className={s.modeDetail}>{m.detail}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
