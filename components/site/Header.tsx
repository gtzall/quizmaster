import { CorPicker } from './CorPicker';
import { HeaderNav } from './HeaderNav';
import { Logo } from './Logo';

export function Header() {
  return (
    <header className='site-header'>
      <div className='bar'>
        <Logo />
        <HeaderNav />
        <CorPicker />
      </div>
    </header>
  );
}
