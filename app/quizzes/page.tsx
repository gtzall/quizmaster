import Link from 'next/link';
import { QuizList } from '@/components/quizzes/QuizList';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { listApproved, summarise } from '@/lib/server/quizzes';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Quizzes da turma', 'Quizzes criados por quem estuda no QuizMaster e aprovados pela moderação.', '/quizzes');
export const dynamic = 'force-dynamic';

export default async function QuizzesPage() {
  const quizzes = await listApproved().then(l => l.map(summarise)).catch(() => null);
  return (
    <Booklet>
      <BookletHead
        letter='E'
        title='Quizzes'
        fields={[{ label: 'Instrução', value: 'Feitos por quem estuda aqui e revisados antes de entrar na lista.', full: true }]}
      />
      <Link className='btn' href='/quizzes/novo' style={{ margin: '6px 0 30px' }}>
        Criar um quiz
      </Link>
      {quizzes === null ? (
        <p className='notice' role='alert'>Não conseguimos carregar a lista agora. Tente de novo em instantes.</p>
      ) : quizzes.length === 0 ? (
        <div className='sheet'>
          <h2 style={{ fontSize: 'clamp(28px, 3.4vw, 44px)', marginBottom: 12 }}>A lista ainda está vazia.</h2>
          <p>Seja a primeira pessoa a publicar: crie um quiz, marque &quot;Lista pública&quot; e ele aparece aqui depois da moderação.</p>
        </div>
      ) : (
        <QuizList quizzes={quizzes} />
      )}
    </Booklet>
  );
}
