import Link from 'next/link';
import { QuizList } from '@/components/quizzes/QuizList';
import { listApproved, summarise } from '@/lib/server/quizzes';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Quizzes da turma', 'Quizzes criados por quem estuda no QuizMaster e aprovados pela moderação.', '/quizzes');
export const dynamic = 'force-dynamic';

export default async function QuizzesPage() {
  const quizzes = await listApproved().then(l => l.map(summarise)).catch(() => null);
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Quizzes da turma</h1>
        <p>Feitos por quem estuda aqui e revisados antes de entrar na lista.</p>
        <Link className='btn btn-pen' href='/quizzes/novo' style={{ marginTop: 18 }}>
          Criar um quiz
        </Link>
      </header>
      {quizzes === null ? (
        <p className='notice' role='alert'>Não conseguimos carregar a lista agora. Tente de novo em instantes.</p>
      ) : quizzes.length === 0 ? (
        <div className='sheet'>
          <h2 style={{ fontSize: 30, marginBottom: 10 }}>A lista ainda está vazia.</h2>
          <p>Seja a primeira pessoa a publicar: crie um quiz, marque &quot;Lista pública&quot; e ele aparece aqui depois da moderação.</p>
        </div>
      ) : (
        <QuizList quizzes={quizzes} />
      )}
    </div>
  );
}
