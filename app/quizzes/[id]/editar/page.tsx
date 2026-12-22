import { notFound, redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { Page } from '@/components/site/Page';
import { currentUser } from '@/lib/server/auth';
import { getQuiz, isQuizId } from '@/lib/server/quizzes';

export const metadata = { title: 'Editar quiz', description: 'Mude as questões, a explicação e quem pode abrir o seu quiz.', alternates: { canonical: null }, robots: { index: false } };

export default async function EditarQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([currentUser(), params]);
  if (!user) redirect(isQuizId(id) ? `/entrar?volta=/quizzes/${id}/editar` : '/entrar');
  const quiz = await getQuiz(id);
  if (!quiz || quiz.ownerId !== user.id) notFound();
  const { title, subject, description, visibility, questions } = quiz;
  return (
    <Page narrow title='Editar quiz' lead={visibility === 'public' ? 'Ao salvar, ele volta para a fila da moderação.' : undefined}>
      <QuizEditor id={quiz.id} initial={{ title, subject, description, visibility, questions }} />
    </Page>
  );
}
