import { redirect } from 'next/navigation';
import { QuizEditor } from '@/components/quizzes/QuizEditor';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { currentUser } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Criar quiz', 'Monte seu próprio quiz e compartilhe por link.', '/quizzes/novo'), robots: { index: false } };

export default async function NovoQuizPage() {
  if (!(await currentUser())) redirect('/entrar');
  return (
    <Booklet>
      <BookletHead long title='Criar um quiz' fields={[{ label: 'Instrução', value: 'De 3 a 40 questões, com 2 a 5 alternativas cada. Começa privado, e você escolhe quem pode abrir.', full: true }]} />
      <QuizEditor />
    </Booklet>
  );
}
