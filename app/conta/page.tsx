import { Suspense } from 'react';
import { AccountClient } from '@/components/account/AccountClient';
import { Booklet, BookletHead } from '@/components/site/Booklet';
import { currentUser } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Sua conta', 'Histórico, acerto por área e duelos.', '/conta'), robots: { index: false } };

export default async function ContaPage() {
  const user = await currentUser();
  return (
    <Booklet wide>
      <BookletHead
        title={user ? 'Boletim' : 'Seu progresso'}
        fields={[
          { label: 'Nome', value: user?.name ?? 'sem conta' },
          { label: 'Guardado em', value: user ? 'sua conta' : 'este navegador' },
        ]}
      />
      <Suspense>
        <AccountClient />
      </Suspense>
    </Booklet>
  );
}
