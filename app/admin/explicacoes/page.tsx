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
    <Page narrow title='Explicações' lead='O aluno só vê a explicação que você aprovou. Nas outras, o site diz que ela está em revisão.'>
      <ExplanationDesk questions={EXPLAINED} start={await readings()} />
    </Page>
  );
}
