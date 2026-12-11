import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeleteQuiz } from '@/components/quizzes/DeleteQuiz';
import { QuizList } from '@/components/quizzes/QuizList';
import { currentUser } from '@/lib/server/auth';
import { listByOwner, summarise } from '@/lib/server/quizzes';

export const metadata = { title: 'Meus quizzes', robots: { index: false } };

export default async function MeusQuizzesPage() {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const quizzes = (await listByOwner(user.id)).map(summarise);
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Meus quizzes</h1>
        <Link className='btn btn-pen' href='/quizzes/novo' style={{ marginTop: 18 }}>
          Criar um quiz
        </Link>
      </header>
      {quizzes.length === 0 ? (
        <div className='sheet'>
          <h2 style={{ fontSize: 30, marginBottom: 10 }}>Você ainda não criou nenhum.</h2>
          <p>Um quiz pode ter de 3 a 40 questões. Ele começa privado.</p>
        </div>
      ) : (
        <QuizList
          quizzes={quizzes}
          owner
          actions={q => (
            <>
              <Link className='btn btn-small' href={`/quizzes/${q.id}/editar`}>
                Editar
              </Link>
              <DeleteQuiz id={q.id} title={q.title} />
            </>
          )}
        />
      )}
    </div>
  );
}
