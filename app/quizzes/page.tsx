import Link from 'next/link';
import { QuizShelf } from '@/components/quizzes/QuizShelf';
import { Lost } from '@/components/site/Lost';
import { Page } from '@/components/site/Page';
import { listApproved, summarise } from '@/lib/server/quizzes';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Quizzes da turma', 'Quizzes criados por quem estuda no QuizMaster e aprovados pela moderação.', '/quizzes');
export const dynamic = 'force-dynamic';

export default async function QuizzesPage() {
  const quizzes = await listApproved().then(l => l.map(summarise)).catch(() => null);
  return (
    <Page title='Quizzes' lead='Feitos por quem estuda aqui, e revisados antes de entrar na lista.'>
      {!!quizzes?.length && (
        <Link className='btn' href='/quizzes/novo' style={{ marginBottom: 24 }}>
          Criar um quiz
        </Link>
      )}
      {quizzes === null ? (
        <p className='error' role='alert'>Não conseguimos carregar a lista agora. Tente de novo em instantes.</p>
      ) : quizzes.length === 0 ? (
        <Lost
          heading='h2'
          who='descolado'
          state='waiting'
          title='A prateleira está vazia.'
          actions={
            <>
              <Link className='btn' href='/quizzes/novo'>
                Criar o primeiro
              </Link>
              <Link className='btn soft' href='/treino'>
                Treinar com o ENEM
              </Link>
            </>
          }
        >
          Escreva três questões, escolha “Lista pública” e ele aparece aqui depois que a moderação ler.
        </Lost>
      ) : (
        <QuizShelf quizzes={quizzes} />
      )}
    </Page>
  );
}
