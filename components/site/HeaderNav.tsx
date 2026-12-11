'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const LINKS = [
  { href: '/prova', label: 'Prova ENEM' },
  { href: '/treino', label: 'Treino rápido' },
  { href: '/estudo', label: 'Modo estudo' },
  { href: '/duelo', label: 'Duelo' },
  { href: '/quizzes', label: 'Quizzes' },
];

export function HeaderNav({ userName }: { userName: string | null }) {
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
        <Link href={userName ? '/conta' : '/entrar'} className='nav-account' aria-current={current(userName ? '/conta' : '/entrar')}>
          {userName ? `Sua conta` : 'Entrar'}
        </Link>
      </nav>
    </>
  );
}
