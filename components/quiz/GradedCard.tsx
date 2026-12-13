import type { Question } from '@/lib/questions/types';
import { Bubble } from './Bubble';
import s from './result.module.css';

/** Red pen marks: a tick, a cross, and the ring around the right letter. */
const TICK = 'M3 12 9 19 22 3';
const CROSS = 'M4 4 19 19M19 3 5 20';
const RING = 'M30 4C16 0 3 8 4 21c1 12 13 18 25 14 11-4 12-19 4-27-5-5-13-6-19-3';

function Red({ d, box, className }: { d: string; box: string; className: string }) {
  return (
    <svg className={`${s.red} ${className}`} viewBox={box} aria-hidden='true'>
      <path pathLength={1} d={d} />
    </svg>
  );
}

/** The student's answer card. Rows before `marked` already have the teacher's red marks. */
export function GradedCard({ questions, answers, marked }: { questions: Question[]; answers: (number | null)[]; marked: number }) {
  return (
    <ol className={s.card} style={{ '--cell': questions.length > 20 ? '21px' : '28px' } as React.CSSProperties} aria-label='Cartão-resposta corrigido'>
      {questions.map((q, i) => {
        const a = answers[i] ?? null;
        const right = a === q.correct;
        const done = i < marked;
        return (
          <li key={q.id} className={s.line}>
            <span className='sr-only'>
              Questão {i + 1}: {a === null ? 'em branco' : `marcou ${q.alternatives[a].letter}`}, {right ? 'certa' : `a certa é ${q.alternatives[q.correct].letter}`}.
            </span>
            <span className={s.num} aria-hidden='true'>
              {i + 1}
            </span>
            {q.alternatives.map((alt, j) => (
              <span key={alt.letter} className={s.cell} aria-hidden='true'>
                <Bubble letter={alt.letter} on={a === j} size='var(--cell)' />
                {done && !right && j === q.correct && <Red d={RING} box='0 0 40 40' className={s.ring} />}
              </span>
            ))}
            <span className={s.mark}>{done && <Red d={right ? TICK : CROSS} box='0 0 24 24' className={s.tick} />}</span>
          </li>
        );
      })}
    </ol>
  );
}
