import { AuthForm } from '@/components/account/AuthForm';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Criar conta', 'Crie sua conta no QuizMaster para guardar o histórico, ver a evolução por área e criar quizzes.', '/cadastro');

export default function CadastroPage() {
  return <AuthForm kind='signup' title='Criar conta' lead='O que você já respondeu neste navegador vem junto.' />;
}
