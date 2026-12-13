import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeleteQuiz } from '@/components/quizzes/DeleteQuiz';
import { QuizPlay } from '@/components/quizzes/QuizPlay';
import { ShareBox } from '@/components/quizzes/ShareBox';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { currentUser, isAdmin } from '@/lib/server/auth';
import { canView, getQuiz, quizToQuestions } from '@/lib/server/quizzes';
import { SITE_URL } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const [quiz, user, admin] = await Promise.all([getQuiz(id), currentUser(), isAdmin()]);
  if (!quiz || !canView(quiz, { userId: user?.id ?? null, admin })) return null;
  return { quiz, owner: quiz.ownerId === user?.id };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).id);
  if (!data) notFound();
  const { quiz } = data;
  const listed = quiz.visibility === 'public' && quiz.status === 'approved';
  return {
    title: quiz.title,
    description: quiz.description || `Quiz de ${quiz.subject} com ${quiz.questions.length} questões.`,
    alternates: { canonical: `/quizzes/${quiz.id}` },
    robots: { index: listed },
  };
}

export default async function QuizPage({ params }: Props) {
  const data = await load((await params).id);
  if (!data) notFound();
  const { quiz, owner } = data;
  return (
    <Booklet>
      <BookletHead
        long
        title={quiz.title}
        fields={[
          { label: 'Matéria', value: quiz.subject },
          { label: 'Questões', value: quiz.questions.length },
          { label: 'Autor', value: quiz.ownerName },
          ...(quiz.description ? [{ label: 'Sobre', value: quiz.description, full: true }] : []),
        ]}
      />
      <QuizPlay questions={quizToQuestions(quiz)} title={quiz.title} subject={quiz.subject}>
      {owner ? (
        <div className='sheet'>
          {quiz.visibility === 'private' ? (
            <p>Este quiz está privado: só você consegue abrir. Para compartilhar, edite e escolha &quot;Quem tiver o link&quot;.</p>
          ) : (
            <ShareBox url={`${SITE_URL}/quizzes/${quiz.id}`} />
          )}
          {quiz.status === 'pending' && <p className='muted'>Aguardando moderação para entrar na lista pública.</p>}
          {(quiz.blocked || quiz.status === 'rejected') && (
            <p className='form-error'>
              A moderação não aprovou este quiz, então só você consegue abrir. Edite, deixe como &quot;Lista pública&quot; e salve para pedir outra
              revisão.
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className='btn btn-small' href={`/quizzes/${quiz.id}/editar`}>
              Editar
            </Link>
            <DeleteQuiz id={quiz.id} title={quiz.title} />
          </div>
        </div>
      ) : undefined}
      </QuizPlay>
    </Booklet>
  );
}
