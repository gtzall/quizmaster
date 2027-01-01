import { Door } from '@/components/account/Door';
import { betaFechado } from '@/lib/server/beta';

/** Shared, so going from one to the other keeps what was typed and the class walks across. */
export default function PortaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Read when the site is built: the page stays static, and the codes never leave the server. */}
      <Door beta={betaFechado()} />
      {children}
    </>
  );
}
