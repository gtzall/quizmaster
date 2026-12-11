import { AuthForm } from '@/components/account/AuthForm';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Criar conta', 'Crie sua conta no QuizMaster para guardar o histórico, ver a evolução por área e criar quizzes.', '/cadastro');

export default function CadastroPage() {
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Criar conta</h1>
        <p>Nome, e-mail e senha. Seu histórico sem conta vem junto.</p>
      </header>
      <AuthForm kind='signup' />
    </div>
  );
}
