import Link from 'next/link';
import { QuizList } from '@/components/quizzes/QuizList';
import { Page } from '@/components/site/Page';
import { listApproved, summarise } from '@/lib/server/quizzes';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Quizzes da turma', 'Quizzes criados por quem estuda no QuizMaster e aprovados pela moderação.', '/quizzes');
export const dynamic = 'force-dynamic';

export default async function QuizzesPage() {
  const quizzes = await listApproved().then(l => l.map(summarise)).catch(() => null);
  return (
    <Page title='Quizzes' lead='Feitos por quem estuda aqui, e revisados antes de entrar na lista.'>
      <Link className='btn' href='/quizzes/novo' style={{ marginBottom: 24 }}>
        Criar um quiz
      </Link>
      {quizzes === null ? (
        <p className='error' role='alert'>Não conseguimos carregar a lista agora. Tente de novo em instantes.</p>
      ) : quizzes.length === 0 ? (
        <div className='card'>
          <h2>A lista ainda está vazia.</h2>
          <p>Seja a primeira pessoa a publicar: crie um quiz, escolha &quot;Lista pública&quot; e ele aparece aqui depois da moderação.</p>
        </div>
      ) : (
        <QuizList quizzes={quizzes} />
      )}
    </Page>
  );
}
