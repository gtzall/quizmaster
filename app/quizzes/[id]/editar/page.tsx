import { notFound, redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { currentUser } from '@/lib/server/auth';
import { getQuiz } from '@/lib/server/quizzes';

export const metadata = { title: 'Editar quiz', description: 'Mude as questões, a explicação e quem pode abrir o seu quiz.', alternates: { canonical: null }, robots: { index: false } };

export default async function EditarQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect('/entrar');
  const quiz = await getQuiz((await params).id);
  if (!quiz || quiz.ownerId !== user.id) notFound();
  const { title, subject, description, visibility, questions } = quiz;
  return (
    <Booklet>
      <BookletHead long title='Editar quiz' fields={visibility === 'public' ? [{ label: 'Atenção', value: 'Ao salvar, o quiz volta para a fila da moderação.', full: true }] : []} />
      <QuizEditor id={quiz.id} initial={{ title, subject, description, visibility, questions }} />
    </Booklet>
  );
}
