import { redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { Page } from '@/components/site/Page';
import { currentUser } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Criar quiz', 'Monte seu próprio quiz e compartilhe por link.', '/quizzes/novo'), robots: { index: false } };

export default async function NovoQuizPage() {
  if (!(await currentUser())) redirect('/entrar?volta=/quizzes/novo');
  return (
    <Page narrow title='Criar um quiz' lead='De 3 a 40 questões, com 2 a 5 alternativas cada. O que você escrever fica guardado neste navegador até salvar.'>
      <QuizEditor />
    </Page>
  );
}
