import Link from 'next/link';
import type { ReactNode } from 'react';
import { Favoritar } from '@/components/favoritos/Favoritar';
import { chaveDe } from '@/lib/favoritos';
import type { QuizSummary } from '@/lib/server/quizzes';
import s from './list.module.css';

const STATUS: Record<QuizSummary['status'], string> = {
  none: '',
  pending: 'aguardando moderação',
  approved: 'na lista pública',
  rejected: 'recusado pela moderação',
};
const VIS: Record<QuizSummary['visibility'], string> = { private: 'só você', link: 'quem tiver o link', public: 'público' };

export function QuizList({ quizzes, owner = false, actions }: { quizzes: QuizSummary[]; owner?: boolean; actions?: (q: QuizSummary) => ReactNode }) {
  return (
    <ul className={s.list}>
      {quizzes.map(q => (
        <li key={q.id} className={s.item}>
          <Link href={`/quizzes/${q.id}`} className={s.title}>
            {q.title}
          </Link>
          <Favoritar k={chaveDe('quiz', q.id)} nome={q.title} />
          <div className={s.about}>
            <span>
              {q.subject}, {q.count} questões{owner ? `, ${VIS[q.visibility]}${STATUS[q.status] ? `, ${STATUS[q.status]}` : ''}` : q.by ? `, por ${q.by}` : ''}
            </span>
            {q.description && <span>{q.description}</span>}
            {owner && q.doubtful.length > 0 && (
              <span className={s.check}>
                Confira a resposta certa {q.doubtful.length === 1 ? 'da questão' : 'das questões'} {q.doubtful.join(', ')}. Um erro antigo do editor trocava a certa quando havia uma alternativa em branco antes dela. Abra em Editar e salve de novo.
              </span>
            )}
            {actions && <span className={s.actions}>{actions(q)}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
