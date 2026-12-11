import Link from 'next/link';
import type { ReactNode } from 'react';
import type { QuizSummary } from '@/lib/server/quizzes';

const STATUS: Record<QuizSummary['status'], string> = {
  none: '',
  pending: 'aguardando moderação',
  approved: 'na lista pública',
  rejected: 'recusado pela moderação',
};
const VIS: Record<QuizSummary['visibility'], string> = { private: 'só você', link: 'quem tiver o link', public: 'público' };

export function QuizList({ quizzes, owner = false, actions }: { quizzes: QuizSummary[]; owner?: boolean; actions?: (q: QuizSummary) => ReactNode }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, borderTop: '2px solid var(--graphite)' }}>
      {quizzes.map(q => (
        <li key={q.id} style={{ padding: '18px 0', borderBottom: '1px solid var(--paper-edge)', display: 'grid', gap: 6 }}>
          <Link href={`/quizzes/${q.id}`} style={{ fontFamily: 'var(--font-display)', fontSize: 28, lineHeight: 1.1, textDecoration: 'none' }}>
            {q.title}
          </Link>
          <span className='muted'>
            {q.subject}, {q.count} questões{owner ? `, ${VIS[q.visibility]}${STATUS[q.status] ? `, ${STATUS[q.status]}` : ''}` : `, por ${q.ownerName}`}
          </span>
          {q.description && <span>{q.description}</span>}
          {actions && <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>{actions(q)}</span>}
        </li>
      ))}
    </ul>
  );
}
