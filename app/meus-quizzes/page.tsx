import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeleteQuiz } from '@/components/quizzes/DeleteQuiz';
import { QuizList } from '@/components/quizzes/QuizList';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { currentUser } from '@/lib/server/auth';
import { listByOwner, summarise } from '@/lib/server/quizzes';

export const metadata = { title: 'Meus quizzes', description: 'Os quizzes que você criou.', alternates: { canonical: '/meus-quizzes' }, robots: { index: false } };

export default async function MeusQuizzesPage() {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const quizzes = (await listByOwner(user.id)).map(summarise);
  return (
    <Booklet>
      <BookletHead long title='Meus quizzes' />
      <Link className='btn' href='/quizzes/novo' style={{ margin: '0 0 30px' }}>
        Criar um quiz
      </Link>
      {quizzes.length === 0 ? (
        <div className='sheet'>
          <h2 style={{ fontSize: 'clamp(28px, 3.4vw, 44px)', marginBottom: 12 }}>Você ainda não criou nenhum.</h2>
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
    </Booklet>
  );
}
