import { redirect } from 'next/navigation';
import { ReportDesk } from '@/components/admin/ReportDesk';
import { Page } from '@/components/site/Page';
import { comNome } from '@/lib/server/alvos';
import { isAdmin } from '@/lib/server/auth';
import { lerAvisos } from '@/lib/server/avisos';
import { lerRecados } from '@/lib/server/recados';

export const metadata = { title: 'Avisos', description: 'Erros avisados e recados de quem usa o QuizMaster.', alternates: { canonical: null }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Mistakes people found, together by question, and the messages from the contact page. */
export default async function AvisosPage() {
  if (!(await isAdmin())) redirect('/admin');
  const [avisos, recados] = await Promise.all([lerAvisos().then(comNome), lerRecados()]);
  return (
    <Page narrow title='Avisos' lead='Erros que os alunos acharam e recados da página de contato. E-mail, só de quem pediu resposta.'>
      <ReportDesk avisos={avisos} recados={recados} />
    </Page>
  );
}
