'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, type CSSProperties } from 'react';
import { Character } from '@/components/cast';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useGoing } from '@/lib/client/going';
import { useAccount } from '@/lib/client/account';
import { useLook } from '@/lib/client/look';
import { Logo } from './Logo';
import s from './shell.module.css';

/** Which place of the site each path belongs to. */
const PLACES = {
  provas: ['/provas'],
  estudar: ['/estudar', '/prova', '/treino', '/estudo', '/revisao', '/redacao', '/quizzes', '/meus-quizzes'],
  favoritos: ['/favoritos'],
  ranking: ['/ranking'],
  desafios: ['/desafios', '/desafio', '/duelo'],
  turmas: ['/turmas'],
  conta: ['/conta', '/entrar', '/cadastro'],
};
type Place = keyof typeof PLACES;
const placeOf = (path: string) => (Object.keys(PLACES) as Place[]).find(p => PLACES[p].some(x => path === x || path.startsWith(`${x}/`)));

const LINKS: { place: Place; href: string; label: string }[] = [
  { place: 'estudar', href: '/estudar', label: 'Estudar' },
  { place: 'provas', href: '/provas', label: 'Provas' },
  { place: 'ranking', href: '/ranking', label: 'Ranking' },
  { place: 'desafios', href: '/desafios', label: 'Desafios' },
  { place: 'turmas', href: '/turmas', label: 'Turmas' },
];
const TABS: { place: Place; href: string; label: string; icon: IconName }[] = [
  { place: 'estudar', href: '/estudar', label: 'Estudar', icon: 'livro' },
  { place: 'provas', href: '/provas', label: 'Provas', icon: 'prova' },
  { place: 'ranking', href: '/ranking', label: 'Ranking', icon: 'rank' },
  { place: 'desafios', href: '/desafios', label: 'Desafios', icon: 'raio' },
  { place: 'conta', href: '/conta', label: 'Você', icon: 'eu' },
];

export function TopBar() {
  const path = usePathname();
  const { user, ready } = useAccount();
  const look = useLook();
  const here = placeOf(path);
  return (
    <header className={`shell-top ${s.top}`} data-home={path === '/'}>
      <Logo />
      <nav className={s.links} aria-label='Principal'>
        {LINKS.map(l => (
          <Link key={l.href} href={l.href} aria-current={here === l.place ? 'page' : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className={s.account} data-ready={ready}>
        <Link href='/favoritos' className={s.fita} aria-label='Favoritos' title='Favoritos' aria-current={here === 'favoritos' ? 'page' : undefined}>
          <Icon name='fita' />
        </Link>
        {user ? (
          <Link href='/conta' className={s.me} aria-current={here === 'conta' ? 'page' : undefined}>
            <Character id={look} size={50} />
            <span>Você</span>
          </Link>
        ) : (
          <>
            <Link href='/entrar' className={s.enter}>
              Entrar
            </Link>
            <Link href='/comecar' className={`btn small ${s.begin}`}>
              Começar
            </Link>
          </>
        )}
      </div>
    </header>
  );
}

export function TabBar() {
  const path = usePathname();
  // The pill goes with the tap, not with the page.
  const here = placeOf(useGoing() ?? path);
  // On a phone the classes live beside the ranking.
  const on = TABS.findIndex(t => t.place === (here === 'turmas' ? 'ranking' : here === 'favoritos' ? 'conta' : here));
  return (
    <nav className={`shell-tabs ${s.tabs}`} aria-label='Principal' style={{ '--i': Math.max(0, on) } as CSSProperties} data-on={on >= 0}>
      <span className={s.pill} aria-hidden='true' />
      {TABS.map((t, i) => (
        <Link key={t.href} href={t.href} aria-current={i === on ? 'page' : undefined}>
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** While a round is on, only the round is on the screen. */
export function useFocusMode(on: boolean) {
  // Before the paint: what comes in next is measured with the bars already in place.
  useLayoutEffect(() => {
    if (!on) return;
    document.documentElement.dataset.focus = '';
    return () => {
      delete document.documentElement.dataset.focus;
    };
  }, [on]);
}
