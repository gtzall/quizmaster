import type { Question } from '@/lib/questions/types';
import s from './question.module.css';

/** The explanation, one step per paragraph, and who wrote it. */
export function Why({ question: q }: { question: Question }) {
  if (!q.explanation) return null;
  return (
    <div className={s.why}>
      {q.explanation.split('\n').map((line, i) => (
        <p key={i}>{line.replace(/ ([÷×+−]) /g, '\u00a0$1\u00a0')}</p>
      ))}
      {q.source === 'enem' && <small>Explicação do QuizMaster, não do INEP.</small>}
    </div>
  );
}
