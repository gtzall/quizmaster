import { redirect } from 'next/navigation';
import { UsageDesk } from '@/components/admin/UsageDesk';
import { Page } from '@/components/site/Page';
import { isAdmin } from '@/lib/server/auth';
import { gravarUso, lerUso } from '@/lib/server/uso';

export const metadata = { title: 'Uso', description: 'Totais de uso do QuizMaster por dia.', alternates: { canonical: null }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** How much the site was used, by day. There is nobody to look up here: only totals were ever kept. */
export default async function UsoPage() {
  if (!(await isAdmin())) redirect('/admin');
  // What this server still has in memory comes along.
  await gravarUso().catch(() => undefined);
  return (
    <Page narrow title='Uso' lead='Totais de cada dia, sem nada que diga quem foi.'>
      <UsageDesk dias={await lerUso()} />
    </Page>
  );
}
