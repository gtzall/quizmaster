import { notFound, redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { currentUser } from '@/lib/server/auth';
import { getQuiz } from '@/lib/server/quizzes';

export const metadata = { title: 'Editar quiz', robots: { index: false } };

export default async function EditarQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const quiz = await getQuiz((await params).id);
  if (!quiz || quiz.ownerId !== user.id) notFound();
  const { title, subject, description, visibility, questions } = quiz;
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Editar quiz</h1>
        {visibility === 'public' && <p>Ao salvar, o quiz volta para a fila da moderação.</p>}
      </header>
      <QuizEditor id={quiz.id} initial={{ title, subject, description, visibility, questions }} />
    </div>
  );
}
