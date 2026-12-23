import { AdminAuth } from '@/components/admin/AdminAuth';
import { ModerationPanel } from '@/components/admin/ModerationPanel';
import { Page } from '@/components/site/Page';
import { adminExists, isAdmin } from '@/lib/server/auth';
import { readings } from '@/lib/server/explanations';
import { pageMeta } from '@/lib/site';
import { doubtfulKeys, listApproved, listPending, type QuizRecord } from '@/lib/server/quizzes';

export const metadata = {
  ...pageMeta('Moderação', 'Área restrita: revisão dos quizzes enviados para a lista pública.', '/admin'),
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

const listed = (q: QuizRecord) => ({ ...q, doubtful: doubtfulKeys(q) });

export default async function AdminPage() {
  const [exists, admin] = await Promise.all([adminExists(), isAdmin()]);
  if (!exists || !admin) {
    return (
      <Page narrow title={exists ? 'Moderação' : 'Criar administrador'}>
        {!exists && !process.env.ADMIN_SETUP_CODE && process.env.NODE_ENV === 'production' ? (
          <div className='card'>
            <p style={{ margin: 0 }}>
              A criação está fechada. Defina a variável <strong>ADMIN_SETUP_CODE</strong> no servidor e volte aqui com o código.
            </p>
          </div>
        ) : (
          <AdminAuth mode={exists ? 'login' : 'setup'} code={!exists && !!process.env.ADMIN_SETUP_CODE} />
        )}
      </Page>
    );
  }
  const [pending, approved, texts] = await Promise.all([listPending(), listApproved(), readings()]);
  return (
    <Page title='Moderação' lead='Quiz marcado como público espera aqui. Só entra na lista depois de aprovado.'>
      <ModerationPanel pending={pending.map(listed)} approved={approved.map(listed)} unread={texts.filter(t => !t.read && !t.hidden).length} />
    </Page>
  );
}
