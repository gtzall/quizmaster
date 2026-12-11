import { currentUser } from '@/lib/server/auth';
import { HeaderNav } from './HeaderNav';
import { Logo } from './Logo';

export async function Header() {
  const user = await currentUser().catch(() => null);
  return (
    <header className='site-header'>
      <div className='wrap'>
        <Logo />
        <HeaderNav userName={user?.name ?? null} />
      </div>
    </header>
  );
}
