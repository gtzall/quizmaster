import { AdminAuth } from '@/components/admin/AdminAuth';
import { ModerationPanel } from '@/components/admin/ModerationPanel';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { adminExists, isAdmin } from '@/lib/server/auth';
import { listApproved, listPending } from '@/lib/server/quizzes';

export const metadata = {
  title: 'Moderação',
  description: 'Área restrita: revisão dos quizzes enviados para a lista pública.',
  alternates: { canonical: '/admin' },
  openGraph: { title: 'Moderação', description: 'Área restrita do QuizMaster.', url: '/admin' },
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [exists, admin] = await Promise.all([adminExists(), isAdmin()]);
  if (!exists || !admin) {
    return (
      <Booklet>
        <BookletHead long title={exists ? 'Moderação' : 'Criar administrador'} />
        <AdminAuth mode={exists ? 'login' : 'setup'} />
      </Booklet>
    );
  }
  const [pending, approved] = await Promise.all([listPending(), listApproved()]);
  return (
    <Booklet>
      <BookletHead long title='Moderação' fields={[{ label: 'Instrução', value: 'Quiz marcado como público espera aqui. Só entra na lista depois de aprovado.', full: true }]} />
      <ModerationPanel pending={pending} approved={approved} />
    </Booklet>
  );
}
