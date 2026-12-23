import { redirect } from 'next/navigation';
import { ExplanationDesk } from '@/components/admin/ExplanationDesk';
import { Page } from '@/components/site/Page';
import { EXPLAINED } from '@/lib/questions/explicadas';
import { isAdmin } from '@/lib/server/auth';
import { readings } from '@/lib/server/explanations';

export const metadata = { title: 'Explicações', description: 'Leitura das explicações escritas pelo QuizMaster.', alternates: { canonical: null }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The owner reads each explanation beside its question. Nothing unread reaches a student in production. */
export default async function ExplicacoesPage() {
  if (!(await isAdmin())) redirect('/admin');
  return (
    <Page narrow title='Explicações' lead='Só aparece para os alunos o que você já leu. No lugar das outras, o site diz que o INEP divulga só o gabarito.'>
      <ExplanationDesk questions={EXPLAINED} start={await readings()} />
    </Page>
  );
}
