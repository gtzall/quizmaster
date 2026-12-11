import { AuthForm } from '@/components/account/AuthForm';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Entrar', 'Entre na sua conta do QuizMaster para ver seu histórico e criar quizzes.', '/entrar'), robots: { index: false } };

export default function EntrarPage() {
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Entrar</h1>
      </header>
      <AuthForm kind='login' />
    </div>
  );
}
