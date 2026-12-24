'use client';

import { useEffect, useState } from 'react';
import { Lost } from '@/components/site/Lost';
import { search as find } from '@/lib/search';
import type { QuizSummary } from '@/lib/server/quizzes';
import s from './list.module.css';
import { QuizList } from './QuizList';

/** The public list with a search by title and subject, kept in the address. */
export function QuizShelf({ quizzes }: { quizzes: QuizSummary[] }) {
  const [query, setQuery] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable after mount
  useEffect(() => setQuery(new URLSearchParams(window.location.search).get('busca') ?? ''), []);
  const search = (q: string) => {
    setQuery(q);
    window.history.replaceState(null, '', q.trim() ? `?busca=${encodeURIComponent(q.trim())}` : window.location.pathname);
  };
  const has = find(quizzes.map(q => `${q.title} ${q.subject}`), query);
  const found = quizzes.filter((_, i) => has[i]);
  return (
    <>
      <div className={s.search} role='search'>
        <label htmlFor='busca'>Buscar por título ou matéria</label>
        <input className='input' id='busca' type='search' autoComplete='off' value={query} maxLength={80} onChange={e => search(e.target.value)} />
        <p role='status'>{query.trim() ? (found.length === 1 ? '1 quiz' : `${found.length} quizzes`) : quizzes.length === 1 ? '1 quiz na lista' : `${quizzes.length} quizzes na lista`}</p>
      </div>
      {found.length ? (
        <QuizList quizzes={found} />
      ) : (
        <Lost
          heading='h2'
          who='pombo'
          state='waiting'
          title='Nenhum com esse nome.'
          actions={
            <button className='btn' onClick={() => search('')}>
              Ver a lista toda
            </button>
          }
        >
          Procurei por “{query.trim()}” nos títulos e nas matérias. Tente uma palavra só.
        </Lost>
      )}
    </>
  );
}
