import { AuthForm } from '@/components/account/AuthForm';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Criar conta', 'Crie sua conta no QuizMaster para guardar o histórico, ver a evolução por área e criar quizzes.', '/cadastro');

export default function CadastroPage() {
  return (
    <Booklet>
      <BookletHead
        title='Criar conta'
        long
        fields={[{ label: 'Instrução', value: 'Nome, e-mail e senha. O que você respondeu sem conta neste navegador vem junto.', full: true }]}
      />
      <AuthForm kind='signup' />
    </Booklet>
  );
}
