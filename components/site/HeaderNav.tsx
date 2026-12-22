'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAccount } from '@/lib/client/account';

const LINKS = [
  { href: '/prova', label: 'Prova' },
  { href: '/treino', label: 'Treino' },
  { href: '/estudo', label: 'Estudo' },
  { href: '/duelo', label: 'Duelo' },
  { href: '/quizzes', label: 'Quizzes' },
  { href: '/ranking', label: 'Ranking' },
];

export function HeaderNav() {
  // Read in the browser, so every page can be prerendered and prefetched.
  const { user, ready } = useAccount();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    // Close the mobile menu after navigating.
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? 'page' : undefined);

  return (
    <>
      <button
        type='button'
        className='btn btn-ghost btn-small menu-toggle'
        aria-expanded={open}
        aria-controls='site-nav'
        onClick={() => setOpen(o => !o)}
      >
        {open ? 'Fechar' : 'Menu'}
      </button>
      <nav id='site-nav' className='nav' data-open={open} aria-label='Principal'>
        {LINKS.map(l => (
          <Link key={l.href} href={l.href} aria-current={current(l.href)}>
            {l.label}
          </Link>
        ))}
        <Link
          href={user ? '/conta' : '/entrar'}
          className='nav-account'
          style={{ visibility: ready ? undefined : 'hidden' }}
          aria-current={current(user ? '/conta' : '/entrar')}
        >
          {user ? 'Sua conta' : 'Entrar'}
        </Link>
      </nav>
    </>
  );
}
