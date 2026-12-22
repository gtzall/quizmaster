import { AuthForm } from '@/components/account/AuthForm';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Entrar', 'Entre na sua conta do QuizMaster para ver seu histórico e criar quizzes.', '/entrar'), robots: { index: false } };

export default function EntrarPage() {
  return <AuthForm kind='login' title='Entrar' lead='Use o e-mail e a senha da sua conta.' />;
}
