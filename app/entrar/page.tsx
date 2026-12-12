import { AuthForm } from '@/components/account/AuthForm';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Entrar', 'Entre na sua conta do QuizMaster para ver seu histórico e criar quizzes.', '/entrar'), robots: { index: false } };

export default function EntrarPage() {
  return (
    <Booklet>
      <BookletHead title='Entrar' fields={[{ label: 'Instrução', value: 'Use o e-mail e a senha da sua conta.', full: true }]} />
      <AuthForm kind='login' />
    </Booklet>
  );
}
