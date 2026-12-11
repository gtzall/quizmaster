import { Suspense } from 'react';
import { AccountClient } from '@/components/account/AccountClient';
import { currentUser } from '@/lib/server/auth';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Sua conta', 'Histórico, acerto por área e duelos.', '/conta'), robots: { index: false } };

export default async function ContaPage() {
  const user = await currentUser();
  return (
    <div className='wrap'>
      <header className='page-head'>
        <h1>{user ? `Oi, ${user.name.split(' ')[0]}.` : 'Seu progresso'}</h1>
        <p>{user ? 'Aqui fica tudo o que você respondeu, separado por área.' : 'O que você respondeu neste navegador.'}</p>
      </header>
      <Suspense>
        <AccountClient />
      </Suspense>
    </div>
  );
}
