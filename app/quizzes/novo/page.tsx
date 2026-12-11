import { redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { currentUser } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Criar quiz', 'Monte seu próprio quiz e compartilhe por link.', '/quizzes/novo'), robots: { index: false } };

export default async function NovoQuizPage() {
  if (!(await currentUser())) redirect('/entrar');
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Criar quiz</h1>
        <p>De 3 a 40 questões, de 2 a 5 alternativas cada. Começa privado; você escolhe quem pode abrir.</p>
      </header>
      <QuizEditor />
    </div>
  );
}
