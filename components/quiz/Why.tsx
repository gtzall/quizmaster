import type { Question } from '@/lib/questions/types';
import s from './question.module.css';

/** The explanation, one step per paragraph, and who wrote it. */
export function Why({ question: q }: { question: Question }) {
  if (!q.explanation)
    return q.review ? (
      <div className={s.why}>
        <p>A explicação desta questão está escrita e em revisão. Ela aparece aqui depois que uma pessoa ler e aprovar.</p>
        <small>O gabarito é o oficial, do INEP.</small>
      </div>
    ) : null;
  return (
    <div className={s.why}>
      {q.explanation.split('\n').map((line, i) => (
        <p key={i}>
          {/^A letra [A-E]/.test(line) && <strong>{line.slice(0, 9)}</strong>}
          {line.replace(/^A letra [A-E]/, '').replace(/ ([÷×+−]) /g, '\u00a0$1\u00a0')}
        </p>
      ))}
      {q.source === 'enem' && <small>Explicação do QuizMaster, não do INEP.</small>}
    </div>
  );
}
