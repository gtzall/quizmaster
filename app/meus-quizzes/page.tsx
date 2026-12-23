import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DeleteQuiz } from '@/components/quizzes/DeleteQuiz';
import { QuizList } from '@/components/quizzes/QuizList';
import { Lost } from '@/components/site/Lost';
import { Page } from '@/components/site/Page';
import { currentUser } from '@/lib/server/auth';
import { listByOwner, summarise } from '@/lib/server/quizzes';

export const metadata = { title: 'Meus quizzes', description: 'Os quizzes que você criou.', alternates: { canonical: '/meus-quizzes' }, robots: { index: false } };

export default async function MeusQuizzesPage() {
  const user = await currentUser();
  if (!user) redirect('/entrar?volta=/meus-quizzes');
  const quizzes = (await listByOwner(user.id)).map(summarise);
  return (
    <Page title='Meus quizzes' lead='Começam particulares. Você escolhe quem abre.'>
      {quizzes.length > 0 && (
        <Link className='btn' href='/quizzes/novo' style={{ marginBottom: 24 }}>
          Criar um quiz
        </Link>
      )}
      {quizzes.length === 0 ? (
        <Lost
          heading='h2'
          who='nerd'
          state='thinking'
          title='Você ainda não criou nenhum.'
          actions={
            <Link className='btn' href='/quizzes/novo'>
              Criar um quiz
            </Link>
          }
        >
          Escrever a pergunta é um dos melhores jeitos de estudar. Bastam três questões, e só você vê até decidir mostrar.
        </Lost>
      ) : (
        <QuizList
          quizzes={quizzes}
          owner
          actions={q => (
            <>
              <Link className='btn soft small' href={`/quizzes/${q.id}/editar`}>
                Editar
              </Link>
              <DeleteQuiz id={q.id} title={q.title} />
            </>
          )}
        />
      )}
    </Page>
  );
}
