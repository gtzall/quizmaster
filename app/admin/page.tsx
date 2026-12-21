import { AdminAuth } from '@/components/admin/AdminAuth';
import { ModerationPanel } from '@/components/admin/ModerationPanel';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { adminExists, isAdmin } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';
import { listApproved, listPending } from '@/lib/server/quizzes';

export const metadata = {
  ...pageMeta('Moderação', 'Área restrita: revisão dos quizzes enviados para a lista pública.', '/admin'),
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [exists, admin] = await Promise.all([adminExists(), isAdmin()]);
  if (!exists || !admin) {
    return (
      <Booklet>
        <BookletHead long title={exists ? 'Moderação' : 'Criar administrador'} />
        {!exists && !process.env.ADMIN_SETUP_CODE && process.env.NODE_ENV === 'production' ? (
          <div className='sheet'>
            <p style={{ margin: 0 }}>
              A criação está fechada. Defina a variável <strong>ADMIN_SETUP_CODE</strong> no servidor e volte aqui com o código.
            </p>
          </div>
        ) : (
          <AdminAuth mode={exists ? 'login' : 'setup'} code={!exists && !!process.env.ADMIN_SETUP_CODE} />
        )}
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
