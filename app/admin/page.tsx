import { AdminAuth } from '@/components/admin/AdminAuth';
import { ModerationPanel } from '@/components/admin/ModerationPanel';
import { adminExists, isAdmin } from '@/lib/server/auth';
import { listApproved, listPending } from '@/lib/server/quizzes';

export const metadata = { title: 'Moderação', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [exists, admin] = await Promise.all([adminExists(), isAdmin()]);
  if (!exists || !admin) {
    return (
      <div className='wrap'>
        <header className='page-head'>
          <h1>{exists ? 'Moderação' : 'Criar administrador'}</h1>
        </header>
        <AdminAuth mode={exists ? 'login' : 'setup'} />
      </div>
    );
  }
  const [pending, approved] = await Promise.all([listPending(), listApproved()]);
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>Moderação</h1>
        <p>Quizzes marcados como públicos esperam aqui. Só os aprovados aparecem em /quizzes.</p>
      </header>
      <ModerationPanel pending={pending} approved={approved} />
    </div>
  );
}
